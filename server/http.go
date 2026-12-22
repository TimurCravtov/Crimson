package main

import (
	"crypto/sha256"
	"crypto/subtle"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

const maxBody = 64 << 10

type server struct {
	store    *Store
	password [32]byte
	tries    limiter
	webDir   string
}

func NewServer(store *Store, password, webDir string) http.Handler {
	s := &server{store: store, password: sha256.Sum256([]byte(password)), webDir: webDir}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { io.WriteString(w, "ok") })
	mux.HandleFunc("POST /api/spaces", s.createSpace)
	mux.HandleFunc("PUT /api/space", s.putShare)
	mux.HandleFunc("DELETE /api/space", s.deleteSpace)
	mux.HandleFunc("POST /api/space/links/{which}", s.newLink)
	mux.HandleFunc("GET /api/partner", s.getPartner)
	mux.HandleFunc("GET /cal/{token}/{file}", s.getCalendar)
	mux.HandleFunc("OPTIONS /api/", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNoContent) })
	mux.HandleFunc("GET /", s.web)
	return headers(mux)
}

func headers(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("X-Robots-Tag", "noindex, nofollow")
		h.Set("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "+
			"connect-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
		if strings.HasPrefix(r.URL.Path, "/api/") {
			// The desktop and phone apps call from their own origin. Nothing here uses cookies, so any origin is fine.
			h.Set("Access-Control-Allow-Origin", "*")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE")
			h.Set("Access-Control-Max-Age", "86400")
			h.Set("Cache-Control", "no-store")
		}
		next.ServeHTTP(w, r)
	})
}

func reply(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func fail(w http.ResponseWriter, status int, message string) {
	reply(w, status, map[string]string{"error": message})
}

func broken(w http.ResponseWriter, err error) {
	log.Printf("storage: %v", err)
	fail(w, http.StatusInternalServerError, "The server could not save this")
}

func bearer(r *http.Request) string {
	token, _ := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	return token
}

// limiter slows down password guessing: ten wrong ones a minute, for everyone together.
type limiter struct {
	mu    sync.Mutex
	since time.Time
	wrong int
}

func (l *limiter) blocked() bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if time.Since(l.since) > time.Minute {
		l.since, l.wrong = time.Now(), 0
	}
	return l.wrong >= 10
}

func (l *limiter) miss() {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.wrong++
}

func (s *server) createSpace(w http.ResponseWriter, r *http.Request) {
	if s.tries.blocked() {
		fail(w, http.StatusTooManyRequests, "Too many wrong passwords. Try again in a minute")
		return
	}
	got := sha256.Sum256([]byte(bearer(r)))
	if subtle.ConstantTimeCompare(got[:], s.password[:]) != 1 {
		s.tries.miss()
		fail(w, http.StatusUnauthorized, "Wrong server password")
		return
	}
	keys, err := s.store.Create()
	if err != nil {
		broken(w, err)
		return
	}
	reply(w, http.StatusCreated, keys)
}

func (s *server) putShare(w http.ResponseWriter, r *http.Request) {
	var share Share
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&share); err != nil {
		fail(w, http.StatusBadRequest, "Could not read the upload")
		return
	}
	if err := share.validate(); err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	now := time.Now().UTC()
	s.changed(w, r, map[string]any{"updated": now}, func(sp *Space) { sp.Share, sp.Updated = share, now })
}

// newLink replaces a link, so the old one stops working at once.
func (s *server) newLink(w http.ResponseWriter, r *http.Request) {
	token := newToken()
	var change func(*Space)
	switch r.PathValue("which") {
	case "calendar":
		change = func(sp *Space) { sp.CalendarHash = hash(token) }
	case "partner":
		change = func(sp *Space) { sp.PartnerHash = hash(token) }
	default:
		fail(w, http.StatusNotFound, "No such link")
		return
	}
	s.changed(w, r, map[string]string{"token": token}, change)
}

func (s *server) changed(w http.ResponseWriter, r *http.Request, body any, change func(*Space)) {
	ok, err := s.store.Update(bearer(r), change)
	switch {
	case !ok:
		fail(w, http.StatusUnauthorized, "This app is no longer connected to the server")
	case err != nil:
		broken(w, err)
	default:
		reply(w, http.StatusOK, body)
	}
}

func (s *server) deleteSpace(w http.ResponseWriter, r *http.Request) {
	ok, err := s.store.Delete(bearer(r))
	switch {
	case !ok:
		fail(w, http.StatusUnauthorized, "This app is no longer connected to the server")
	case err != nil:
		broken(w, err)
	default:
		w.WriteHeader(http.StatusNoContent)
	}
}

func (s *server) getPartner(w http.ResponseWriter, r *http.Request) {
	sp, ok := s.store.Find(partner, bearer(r))
	if !ok {
		fail(w, http.StatusNotFound, "This link does not work any more")
		return
	}
	reply(w, http.StatusOK, map[string]any{"updated": sp.Updated, "partner": sp.Share.Partner})
}

func (s *server) getCalendar(w http.ResponseWriter, r *http.Request) {
	only, isICS := strings.CutSuffix(r.PathValue("file"), ".ics")
	if _, known := looks[only]; !isICS || (!known && only != "crimson") {
		http.NotFound(w, r)
		return
	}
	sp, ok := s.store.Find(calendar, r.PathValue("token"))
	if !ok {
		http.NotFound(w, r)
		return
	}
	if only == "crimson" {
		only = ""
	}
	w.Header().Set("Content-Type", "text/calendar; charset=utf-8")
	w.Header().Set("Cache-Control", "private, no-cache")
	io.WriteString(w, writeICS(sp, only))
}

// web serves the built app and never lists folders.
func (s *server) web(w http.ResponseWriter, r *http.Request) {
	name := path.Clean("/" + r.URL.Path)
	if name == "/" {
		name = "/index.html"
	}
	// OpenInRoot refuses anything that leads out of the web folder.
	f, err := os.OpenInRoot(s.webDir, filepath.FromSlash(name[1:]))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil || info.IsDir() {
		http.NotFound(w, r)
		return
	}
	if strings.HasPrefix(name, "/assets/") {
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
	} else {
		w.Header().Set("Cache-Control", "no-cache")
	}
	http.ServeContent(w, r, name, info.ModTime(), f)
}

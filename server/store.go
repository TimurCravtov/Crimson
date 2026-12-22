package main

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Space is one person's place on the server. Tokens are kept only as hashes, so a copy of the
// data folder does not give anyone working links.
type Space struct {
	ID           string    `json:"id"`
	OwnerHash    string    `json:"ownerHash"`
	CalendarHash string    `json:"calendarHash"`
	PartnerHash  string    `json:"partnerHash"`
	Updated      time.Time `json:"updated"`
	Share        Share     `json:"share"`
}

// Store keeps every space in memory and one JSON file per space on disk.
type Store struct {
	dir    string
	mu     sync.RWMutex
	spaces map[string]Space
	// byHash finds a space from the hash of any of its tokens.
	byHash map[string]string
}

func newToken() string {
	b := make([]byte, 32)
	rand.Read(b) // never fails: it aborts the program instead
	return base64.RawURLEncoding.EncodeToString(b)
}

func hash(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

func OpenStore(dir string) (*Store, error) {
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return nil, err
	}
	s := &Store{dir: dir, spaces: map[string]Space{}, byHash: map[string]string{}}
	files, err := filepath.Glob(filepath.Join(dir, "*.json"))
	if err != nil {
		return nil, err
	}
	for _, file := range files {
		raw, err := os.ReadFile(file)
		if err != nil {
			return nil, err
		}
		var sp Space
		if err := json.Unmarshal(raw, &sp); err != nil {
			return nil, fmt.Errorf("%s: %w", file, err)
		}
		if sp.ID != strings.TrimSuffix(filepath.Base(file), ".json") {
			return nil, fmt.Errorf("%s: the file name does not match its id", file)
		}
		s.index(sp)
	}
	return s, nil
}

func (s *Store) index(sp Space) {
	if old, ok := s.spaces[sp.ID]; ok {
		s.unindex(old)
	}
	s.spaces[sp.ID] = sp
	for _, h := range []string{sp.OwnerHash, sp.CalendarHash, sp.PartnerHash} {
		s.byHash[h] = sp.ID
	}
}

func (s *Store) unindex(sp Space) {
	delete(s.spaces, sp.ID)
	for _, h := range []string{sp.OwnerHash, sp.CalendarHash, sp.PartnerHash} {
		delete(s.byHash, h)
	}
}

func (s *Store) path(id string) string { return filepath.Join(s.dir, id+".json") }

// save writes to disk first, then memory. The caller holds the lock.
func (s *Store) save(sp Space) error {
	raw, err := json.Marshal(sp)
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(s.dir, "*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(raw)
	if err == nil {
		err = tmp.Sync()
	}
	if closeErr := tmp.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	if err := os.Rename(tmp.Name(), s.path(sp.ID)); err != nil {
		return err
	}
	s.index(sp)
	return nil
}

type Keys struct {
	Owner    string `json:"ownerKey"`
	Calendar string `json:"calendarToken"`
	Partner  string `json:"partnerToken"`
}

func (s *Store) Create() (Keys, error) {
	id := make([]byte, 8)
	rand.Read(id)
	k := Keys{Owner: newToken(), Calendar: newToken(), Partner: newToken()}
	s.mu.Lock()
	defer s.mu.Unlock()
	return k, s.save(Space{
		ID: hex.EncodeToString(id), OwnerHash: hash(k.Owner), CalendarHash: hash(k.Calendar), PartnerHash: hash(k.Partner),
	})
}

type role int

const (
	owner role = iota
	calendar
	partner
)

func (sp Space) holds(r role, h string) bool {
	return h == [...]string{owner: sp.OwnerHash, calendar: sp.CalendarHash, partner: sp.PartnerHash}[r]
}

// lookup expects the lock to be held. A token only opens the role it was made for.
func (s *Store) lookup(r role, token string) (Space, bool) {
	h := hash(token)
	sp, ok := s.spaces[s.byHash[h]]
	return sp, ok && sp.holds(r, h)
}

func (s *Store) Find(r role, token string) (Space, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return s.lookup(r, token)
}

// Update changes the space an owner key belongs to. ok is false when the key opens nothing.
func (s *Store) Update(ownerKey string, change func(*Space)) (ok bool, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sp, ok := s.lookup(owner, ownerKey)
	if !ok {
		return false, nil
	}
	change(&sp)
	return true, s.save(sp)
}

func (s *Store) Delete(ownerKey string) (ok bool, err error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	sp, ok := s.lookup(owner, ownerKey)
	if !ok {
		return false, nil
	}
	if err := os.Remove(s.path(sp.ID)); err != nil && !os.IsNotExist(err) {
		return true, err
	}
	s.unindex(sp)
	return true, nil
}

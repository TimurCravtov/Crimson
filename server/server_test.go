package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const password = "correct horse battery"

const upload = `{"events":[
 {"id":"period-9","kind":"period","start":"2026-12-29","end":"2027-01-02"},
 {"id":"fertile-9","kind":"fertile","start":"2027-01-07","end":"2027-01-13"}],
 "partner":{"name":"Ana","cycleStart":"2026-12-01","cycleLength":28,"periodLength":5,"avgPeriodLength":5,
 "today":{"date":"2026-12-22","moods":["calm"]}}}`

type client struct {
	t   *testing.T
	url string
}

func (c client) do(method, path, token, body string) (int, string) {
	c.t.Helper()
	req, _ := http.NewRequest(method, c.url+path, strings.NewReader(body))
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		c.t.Fatal(err)
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)
	return res.StatusCode, string(raw)
}

func (c client) want(status int, method, path, token, body string) string {
	c.t.Helper()
	got, text := c.do(method, path, token, body)
	if got != status {
		c.t.Fatalf("%s %s: got %d, want %d: %s", method, path, got, status, text)
	}
	return text
}

func start(t *testing.T, data string) client {
	t.Helper()
	web := t.TempDir()
	os.WriteFile(filepath.Join(web, "index.html"), []byte("<title>Crimson</title>"), 0o600)
	os.Mkdir(filepath.Join(web, "assets"), 0o700)
	store, err := OpenStore(data)
	if err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(NewServer(store, password, web))
	t.Cleanup(srv.Close)
	return client{t, srv.URL}
}

func (c client) connect() (k Keys) {
	c.t.Helper()
	if err := json.Unmarshal([]byte(c.want(201, "POST", "/api/spaces", password, "")), &k); err != nil {
		c.t.Fatal(err)
	}
	return k
}

func TestShareAndRestart(t *testing.T) {
	data := t.TempDir()
	c := start(t, data)
	k := c.connect()
	c.want(200, "PUT", "/api/space", k.Owner, upload)

	c = start(t, data) // a new server on the same folder
	ics := c.want(200, "GET", "/cal/"+k.Calendar+"/crimson.ics", "", "")
	for _, want := range []string{
		"SUMMARY:M :: Crimson\r\n", "SUMMARY:F :: Crimson\r\n",
		"DTSTART;VALUE=DATE:20261229\r\n", "DTEND;VALUE=DATE:20270103\r\n", "COLOR:mediumseagreen\r\n",
	} {
		if !strings.Contains(ics, want) {
			t.Errorf("calendar misses %q", want)
		}
	}
	if only := c.want(200, "GET", "/cal/"+k.Calendar+"/fertile.ics", "", ""); strings.Contains(only, "M :: Crimson") {
		t.Error("fertile calendar shows periods")
	}
	if p := c.want(200, "GET", "/api/partner", k.Partner, ""); !strings.Contains(p, `"calm"`) || strings.Contains(p, "events") {
		t.Errorf("partner sees %s", p)
	}
}

func TestTokensOnlyOpenTheirOwnDoor(t *testing.T) {
	c := start(t, t.TempDir())
	k := c.connect()
	c.want(200, "PUT", "/api/space", k.Owner, upload)
	c.want(401, "PUT", "/api/space", k.Partner, upload)
	c.want(401, "DELETE", "/api/space", k.Calendar, "")
	c.want(404, "GET", "/api/partner", k.Calendar, "")
	c.want(404, "GET", "/api/partner", "", "")
	c.want(404, "GET", "/cal/"+k.Partner+"/crimson.ics", "", "")
	c.want(404, "GET", "/cal/"+k.Calendar+"/other.ics", "", "")
}

func TestNewLinkAndDelete(t *testing.T) {
	data := t.TempDir()
	c := start(t, data)
	k := c.connect()
	var link struct{ Token string }
	json.Unmarshal([]byte(c.want(200, "POST", "/api/space/links/partner", k.Owner, "")), &link)
	c.want(404, "GET", "/api/partner", k.Partner, "")
	c.want(200, "GET", "/api/partner", link.Token, "")
	c.want(204, "DELETE", "/api/space", k.Owner, "")
	c.want(404, "GET", "/api/partner", link.Token, "")
	if left, _ := os.ReadDir(data); len(left) != 0 {
		t.Errorf("files left after deleting: %v", left)
	}
}

func TestBadUploads(t *testing.T) {
	c := start(t, t.TempDir())
	k := c.connect()
	for _, body := range []string{
		"", "{", `{"notes":"secret"}`,
		`{"events":[{"id":"a\r\nX","kind":"period","start":"2026-12-29","end":"2026-12-30"}]}`,
		`{"events":[{"id":"a","kind":"other","start":"2026-12-29","end":"2026-12-30"}]}`,
		`{"events":[{"id":"a","kind":"period","start":"2026-12-29","end":"2026-12-01"}]}`,
		`{"partner":{"cycleStart":"soon","cycleLength":28,"periodLength":5,"avgPeriodLength":5}}`,
		`{"partner":{"name":"` + strings.Repeat("x", maxBody) + `"}}`,
	} {
		c.want(400, "PUT", "/api/space", k.Owner, body)
	}
}

func TestPasswordGuessing(t *testing.T) {
	c := start(t, t.TempDir())
	for range 10 {
		c.want(401, "POST", "/api/spaces", "wrong", "")
	}
	c.want(429, "POST", "/api/spaces", password, "")
}

func TestWeb(t *testing.T) {
	c := start(t, t.TempDir())
	if page := c.want(200, "GET", "/", "", ""); !strings.Contains(page, "Crimson") {
		t.Error("no app at /")
	}
	c.want(404, "GET", "/assets/", "", "")
	c.want(404, "GET", "/..%2f..%2fetc/passwd", "", "")
}

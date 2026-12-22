package main

import (
	"fmt"
	"strings"
	"time"
)

type look struct{ title, name, css, hex string }

// Keep in step with src/lib/share/ics.ts, which writes the same calendar as a file.
var looks = map[string]look{
	"period":    {"M :: Crimson", "Crimson M", "crimson", "#DC143C"},
	"fertile":   {"F :: Crimson", "Crimson F", "mediumseagreen", "#3CB371"},
	"ovulation": {"O :: Crimson", "Crimson O", "orange", "#FFA500"},
}

// writeICS renders all-day events. only narrows it to one kind, which is how calendar apps that
// ignore the colour of single events can still show each kind in its own colour.
func writeICS(sp Space, only string) string {
	cal := look{name: "Crimson", css: "crimson", hex: "#DC143C"}
	if only != "" {
		cal = looks[only]
	}
	var b strings.Builder
	line := func(format string, args ...any) { fmt.Fprintf(&b, format+"\r\n", args...) }
	line("BEGIN:VCALENDAR")
	line("VERSION:2.0")
	line("PRODID:-//Crimson//Cycle calendar//EN")
	line("CALSCALE:GREGORIAN")
	line("METHOD:PUBLISH")
	line("NAME:%s", cal.name)
	line("X-WR-CALNAME:%s", cal.name)
	line("COLOR:%s", cal.css)
	line("X-APPLE-CALENDAR-COLOR:%s", cal.hex)
	line("REFRESH-INTERVAL;VALUE=DURATION:PT6H")
	line("X-PUBLISHED-TTL:PT6H")
	for _, e := range sp.Share.Events {
		if only != "" && e.Kind != only {
			continue
		}
		start, _ := time.Parse(time.DateOnly, e.Start)
		end, _ := time.Parse(time.DateOnly, e.End)
		line("BEGIN:VEVENT")
		line("UID:%s-%s@crimson", e.ID, sp.ID)
		line("DTSTAMP:%s", sp.Updated.UTC().Format("20060102T150405Z"))
		line("DTSTART;VALUE=DATE:%s", start.Format("20060102"))
		// The end of an all-day event is the day after it.
		line("DTEND;VALUE=DATE:%s", end.AddDate(0, 0, 1).Format("20060102"))
		line("SUMMARY:%s", looks[e.Kind].title)
		line("COLOR:%s", looks[e.Kind].css)
		line("TRANSP:TRANSPARENT")
		line("END:VEVENT")
	}
	line("END:VCALENDAR")
	return b.String()
}

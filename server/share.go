package main

import (
	"errors"
	"regexp"
	"slices"
	"time"
	"unicode/utf8"
)

// Share is everything a person's app uploads: dates for the calendar and what they let a partner see.
// The full log and the notes never leave the app.
type Share struct {
	Events  []Event  `json:"events"`
	Partner *Partner `json:"partner"`
}

type Event struct {
	ID    string `json:"id"`
	Kind  string `json:"kind"`
	Start string `json:"start"`
	End   string `json:"end"` // the last day, included
}

type Partner struct {
	Name         string `json:"name"`
	CycleStart   string `json:"cycleStart"`
	CycleLength  int    `json:"cycleLength"`
	PeriodLength int    `json:"periodLength"`
	// AvgPeriodLength is for the next period; PeriodLength is for the one that started on CycleStart.
	AvgPeriodLength int `json:"avgPeriodLength"`
	// LutealLength is left out when the fertile window is not shared.
	LutealLength *int   `json:"lutealLength,omitempty"`
	Today        *Today `json:"today,omitempty"`
}

type Today struct {
	Date     string   `json:"date"`
	Moods    []string `json:"moods,omitempty"`
	Symptoms []string `json:"symptoms,omitempty"`
}

var (
	kinds  = []string{"period", "fertile", "ovulation"}
	idRule = regexp.MustCompile(`^[a-z0-9-]{1,40}$`)
)

func (s *Share) validate() error {
	if len(s.Events) > 200 {
		return errors.New("too many events")
	}
	for _, e := range s.Events {
		if !idRule.MatchString(e.ID) || !slices.Contains(kinds, e.Kind) {
			return errors.New("bad event")
		}
		start, err1 := time.Parse(time.DateOnly, e.Start)
		end, err2 := time.Parse(time.DateOnly, e.End)
		if err1 != nil || err2 != nil || end.Before(start) || end.Sub(start) > 60*24*time.Hour {
			return errors.New("bad event dates")
		}
	}
	if s.Partner == nil {
		return nil
	}
	return s.Partner.validate()
}

func (p *Partner) validate() error {
	if utf8.RuneCountInString(p.Name) > 40 {
		return errors.New("name is too long")
	}
	if _, err := time.Parse(time.DateOnly, p.CycleStart); err != nil {
		return errors.New("bad cycle start")
	}
	if p.CycleLength < 10 || p.CycleLength > 90 || p.PeriodLength < 1 || p.PeriodLength > 60 ||
		p.AvgPeriodLength < 1 || p.AvgPeriodLength > 60 {
		return errors.New("bad cycle lengths")
	}
	if p.LutealLength != nil && (*p.LutealLength < 5 || *p.LutealLength > 30) {
		return errors.New("bad luteal length")
	}
	if p.Today == nil {
		return nil
	}
	if _, err := time.Parse(time.DateOnly, p.Today.Date); err != nil {
		return errors.New("bad date")
	}
	for _, list := range [][]string{p.Today.Moods, p.Today.Symptoms} {
		if len(list) > 20 {
			return errors.New("too many entries")
		}
		for _, id := range list {
			if !idRule.MatchString(id) {
				return errors.New("bad entry")
			}
		}
	}
	return nil
}

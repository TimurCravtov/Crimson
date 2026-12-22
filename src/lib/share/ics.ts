import { addDays } from '../cycle/dates'
import type { CalendarEvent, EventKind } from './share'

/** Keep in step with server/ics.go, which writes the same calendar behind the links. */
export const CALENDAR_LOOK: Record<EventKind, { title: string; css: string; hex: string }> = {
  period: { title: 'M :: Crimson', css: 'crimson', hex: '#DC143C' },
  fertile: { title: 'F :: Crimson', css: 'mediumseagreen', hex: '#3CB371' },
  ovulation: { title: 'O :: Crimson', css: 'orange', hex: '#FFA500' },
}

const compact = (iso: string) => iso.replaceAll('-', '')

/** `owner` keeps event ids the same from one export to the next, so importing again can update instead of duplicate. */
export function toIcs(events: CalendarEvent[], owner: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Crimson//Cycle calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'NAME:Crimson',
    'X-WR-CALNAME:Crimson',
    'COLOR:crimson',
    'X-APPLE-CALENDAR-COLOR:#DC143C',
    ...events.flatMap((e) => [
      'BEGIN:VEVENT',
      `UID:${e.id}-${owner}@crimson`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`,
      // The end of an all-day event is the day after it.
      `DTEND;VALUE=DATE:${compact(addDays(e.end, 1))}`,
      `SUMMARY:${CALENDAR_LOOK[e.kind].title}`,
      `COLOR:${CALENDAR_LOOK[e.kind].css}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    ]),
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}

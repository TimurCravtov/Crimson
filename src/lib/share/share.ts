import { addDays } from '../cycle/dates'
import { SYMPTOM_OPTIONS, type CrimsonData, type CycleStats, type MoodId, type SymptomId } from '../cycle/types'

export type EventKind = 'period' | 'fertile' | 'ovulation'

/** An all-day calendar event; `end` is its last day. */
export interface CalendarEvent {
  id: string
  kind: EventKind
  start: string
  end: string
}

export interface PartnerShare {
  name: string
  cycleStart: string
  cycleLength: number
  periodLength: number
  avgPeriodLength: number
  lutealLength?: number
  today?: { date: string; moods?: MoodId[]; symptoms?: SymptomId[] }
}

export interface SharePrefs {
  calendar: Record<EventKind, boolean>
  /** `invited` stays true while sharing is paused, because the link is still out there. */
  partner: { on: boolean; invited: boolean; name: string; fertile: boolean; moods: boolean; symptoms: boolean }
}

export const DEFAULT_PREFS: SharePrefs = {
  calendar: { period: true, fertile: true, ovulation: true },
  partner: { on: false, invited: false, name: '', fertile: false, moods: false, symptoms: false },
}

const CYCLES_AHEAD = 6
const PERIODS_BACK = 12

/** Logged periods and the next six predicted cycles. A predicted event keeps its id once it is logged. */
export function calendarEvents(data: CrimsonData, stats: CycleStats, kinds: SharePrefs['calendar']): CalendarEvent[] {
  const latest = stats.periods[0]
  if (!latest) return []
  const logged = stats.periods.length
  const events: CalendarEvent[] = []
  if (kinds.period) {
    stats.periods.slice(0, PERIODS_BACK).forEach((p, i) => {
      // While a period is going on, show its usual length rather than only the days logged so far.
      const usual = addDays(p.start, stats.avgPeriodLength - 1)
      const end = i === 0 && stats.isOnPeriodToday && usual > p.end ? usual : p.end
      events.push({ id: `period-${logged - i}`, kind: 'period', start: p.start, end })
    })
  }
  for (let i = 1; i <= CYCLES_AHEAD; i++) {
    const start = addDays(latest.start, stats.avgCycleLength * i)
    if (kinds.period) {
      events.push({ id: `period-${logged + i}`, kind: 'period', start, end: addDays(start, stats.avgPeriodLength - 1) })
    }
    if (!data.settings.showFertileWindow) continue
    const ovulation = addDays(start, -data.settings.lutealLength)
    if (kinds.fertile) {
      events.push({ id: `fertile-${logged + i}`, kind: 'fertile', start: addDays(ovulation, -5), end: addDays(ovulation, 1) })
    }
    if (kinds.ovulation) events.push({ id: `ovulation-${logged + i}`, kind: 'ovulation', start: ovulation, end: ovulation })
  }
  return events.sort((a, b) => a.start.localeCompare(b.start))
}

/** Only what was switched on. Notes and flow are never part of it. */
export function partnerShare(
  data: CrimsonData,
  stats: CycleStats,
  prefs: SharePrefs['partner'],
  today: string,
): PartnerShare | null {
  const latest = stats.periods[0]
  if (!prefs.on || !latest) return null
  const share: PartnerShare = {
    name: prefs.name.trim(),
    cycleStart: latest.start,
    cycleLength: stats.avgCycleLength,
    periodLength: stats.isOnPeriodToday ? Math.max(stats.avgPeriodLength, stats.periodDayToday ?? 1) : latest.length,
    avgPeriodLength: stats.avgPeriodLength,
  }
  if (prefs.fertile && data.settings.showFertileWindow) share.lutealLength = data.settings.lutealLength
  const log = data.logs[today]
  const moods = prefs.moods ? (log?.moods ?? []) : []
  const known = new Set(SYMPTOM_OPTIONS.map((o) => o.id))
  const symptoms = prefs.symptoms ? (log?.symptoms ?? []).filter((id) => known.has(id)) : []
  if (moods.length || symptoms.length) share.today = { date: today, moods: [...moods], symptoms }
  return share
}

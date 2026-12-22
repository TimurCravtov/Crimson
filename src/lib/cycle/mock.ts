import { addDays, todayIso } from './dates'
import {
  DEFAULT_CYCLE_SETTINGS,
  type CrimsonData,
  type DayLog,
  type FlowLevel,
  type MoodId,
  type SymptomId,
} from './types'

/**
 * While true the app runs on made-up data in memory and never reads or writes real logs: in the website's demo
 * (`vite --mode demo`), and on a dev server opened with `?mock=...`. Never in a real build.
 */
export const MOCK =
  import.meta.env.MODE === 'demo' || (import.meta.env.DEV && new URLSearchParams(location.search).has('mock'))

export type Scenario = 'luteal' | 'period' | 'fertile' | 'late' | 'empty'

export const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: 'luteal', label: 'Before period' },
  { id: 'period', label: 'On period' },
  { id: 'fertile', label: 'Fertile' },
  { id: 'late', label: 'Late' },
  { id: 'empty', label: 'No data' },
]

/** Days since the latest period started. */
const DAYS_IN: Record<Exclude<Scenario, 'empty'>, number> = { luteal: 21, period: 1, fertile: 12, late: 31 }

/** Past cycles, newest first: length, then the flow of each period day. */
const CYCLES: [number, string][] = [
  [28, 'mhmll'],
  [29, 'mhhml'],
  [27, 'lhmll'],
  [30, 'mhhmll'],
  [28, 'mhml'],
  [26, 'mhmll'],
  [29, 'lmhml'],
  [28, 'mhmll'],
]
const FLOW: Record<string, FlowLevel> = { l: 'light', m: 'medium', h: 'heavy' }

/** What tends to be logged around a cycle day; negative days count back from the next period. */
const PATTERN: { day: number; every: number; symptoms?: SymptomId[]; moods?: MoodId[]; note?: string }[] = [
  { day: 1, every: 1, symptoms: ['cramps', 'fatigue'], moods: ['sensitive'], note: 'Started in the morning. Warm tea helped.' },
  { day: 2, every: 1, symptoms: ['cramps'], moods: ['low'] },
  { day: 2, every: 2, symptoms: ['backache'] },
  { day: 3, every: 3, symptoms: ['cramps', 'headache'] },
  { day: 5, every: 2, moods: ['calm'] },
  { day: 9, every: 2, moods: ['focused', 'happy'] },
  { day: 14, every: 3, symptoms: ['tender'], moods: ['happy'] },
  { day: 19, every: 4, symptoms: ['insomnia'] },
  { day: -5, every: 2, symptoms: ['acne'] },
  { day: -4, every: 2, symptoms: ['cravings', 'tender'] },
  { day: -3, every: 1, symptoms: ['bloating'], moods: ['irritable'] },
  { day: -2, every: 2, symptoms: ['cravings', 'bloating', 'headache'] },
  { day: -1, every: 3, symptoms: ['insomnia'], moods: ['anxious'] },
]

export function initialScenario(): Scenario {
  const asked = new URLSearchParams(location.search).get('mock')
  return SCENARIOS.find((s) => s.id === asked)?.id ?? 'luteal'
}

export function mockData(scenario: Scenario): CrimsonData {
  const data: CrimsonData = { version: 1, logs: {}, settings: { ...DEFAULT_CYCLE_SETTINGS } }
  if (scenario === 'empty') return data

  const today = todayIso()
  const log = (date: string): DayLog =>
    (data.logs[date] ??= { date, flow: 'none', symptoms: [], moods: [], note: '' })

  let start = addDays(today, -DAYS_IN[scenario])
  for (let c = 0; c <= CYCLES.length; c++) {
    // The cycle in progress has no length yet, so nothing is counted back from its end.
    const length = c === 0 ? null : CYCLES[c - 1][0]
    const flow = CYCLES[c % CYCLES.length][1]
    for (let i = 0; i < flow.length; i++) {
      const date = addDays(start, i)
      if (date <= today) log(date).flow = FLOW[flow[i]]
    }
    for (const p of PATTERN) {
      if (c % p.every !== 0 || (p.day < 0 && length === null)) continue
      const date = addDays(start, p.day < 0 ? length! + p.day : p.day - 1)
      if (date > today) continue
      const entry = log(date)
      entry.symptoms = [...new Set([...entry.symptoms, ...(p.symptoms ?? [])])]
      entry.moods = [...new Set([...entry.moods, ...(p.moods ?? [])])]
      if (p.note && c < 2) entry.note = p.note
    }
    if (c < CYCLES.length) start = addDays(start, -CYCLES[c][0])
  }

  const now = log(today)
  if (!now.symptoms.length) now.symptoms = ['cravings']
  if (!now.moods.length) now.moods = ['calm']
  return data
}

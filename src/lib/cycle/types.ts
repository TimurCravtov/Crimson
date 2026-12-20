export type FlowLevel = 'none' | 'spotting' | 'light' | 'medium' | 'heavy'

export type SymptomId =
  | 'cramps'
  | 'headache'
  | 'bloating'
  | 'fatigue'
  | 'tender'
  | 'backache'
  | 'acne'
  | 'cravings'
  | 'nausea'
  | 'insomnia'

export type MoodId =
  | 'calm'
  | 'happy'
  | 'focused'
  | 'sensitive'
  | 'irritable'
  | 'anxious'
  | 'low'
  | 'sad'

export interface DayLog {
  date: string
  flow: FlowLevel
  symptoms: SymptomId[]
  moods: MoodId[]
  note: string
}

export interface CycleSettings {
  defaultCycleLength: number
  defaultPeriodLength: number
  lutealLength: number
  showFertileWindow: boolean
  weekStartsOn: 0 | 1
}

export interface CrimsonData {
  version: 1
  logs: Record<string, DayLog>
  settings: CycleSettings
}

export interface PeriodSpan {
  start: string
  end: string
  length: number
  cycleLength: number | null
}

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown'

export interface DayPrediction {
  date: string
  loggedFlow: FlowLevel
  isPeriod: boolean
  isPredictedPeriod: boolean
  isFertile: boolean
  isOvulation: boolean
  hasDetails: boolean
}

export interface CycleStats {
  periods: PeriodSpan[]
  avgCycleLength: number
  avgPeriodLength: number
  shortestCycle: number | null
  longestCycle: number | null
  cycleVariation: number | null
  hasHistory: boolean
  isCalculated: boolean
  currentCycleDay: number | null
  currentPhase: CyclePhase
  isOnPeriodToday: boolean
  periodDayToday: number | null
  nextPeriodStart: string | null
  nextPeriodEnd: string | null
  daysUntilNextPeriod: number | null
  isLate: boolean
  lateByDays: number
  ovulationDate: string | null
  fertileStart: string | null
  fertileEnd: string | null
  isFertileToday: boolean
  symptomCounts: { id: SymptomId; label: string; count: number }[]
  predictedPeriodDates: Set<string>
  fertileDates: Set<string>
  ovulationDates: Set<string>
}

export const FLOW_OPTIONS: { id: FlowLevel; label: string; drops: number }[] = [
  { id: 'none', label: 'None', drops: 0 },
  { id: 'spotting', label: 'Spotting', drops: 1 },
  { id: 'light', label: 'Light', drops: 1 },
  { id: 'medium', label: 'Medium', drops: 2 },
  { id: 'heavy', label: 'Heavy', drops: 3 },
]

export const SYMPTOM_OPTIONS: { id: SymptomId; label: string }[] = [
  { id: 'cramps', label: 'Cramps' },
  { id: 'headache', label: 'Headache' },
  { id: 'bloating', label: 'Bloating' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'tender', label: 'Tender breasts' },
  { id: 'backache', label: 'Backache' },
  { id: 'acne', label: 'Skin breakout' },
  { id: 'cravings', label: 'Cravings' },
  { id: 'nausea', label: 'Nausea' },
  { id: 'insomnia', label: 'Poor sleep' },
]

export const MOOD_OPTIONS: { id: MoodId; label: string }[] = [
  { id: 'calm', label: 'Calm' },
  { id: 'happy', label: 'Happy' },
  { id: 'focused', label: 'Focused' },
  { id: 'sensitive', label: 'Sensitive' },
  { id: 'irritable', label: 'Irritable' },
  { id: 'anxious', label: 'Anxious' },
  { id: 'low', label: 'Low energy' },
  { id: 'sad', label: 'Sad' },
]

export const DEFAULT_CYCLE_SETTINGS: CycleSettings = {
  defaultCycleLength: 28,
  defaultPeriodLength: 5,
  lutealLength: 14,
  showFertileWindow: true,
  weekStartsOn: 1,
}

export const EMPTY_DATA: CrimsonData = {
  version: 1,
  logs: {},
  settings: { ...DEFAULT_CYCLE_SETTINGS },
}

export function isPeriodFlow(flow: FlowLevel | undefined): boolean {
  return flow === 'light' || flow === 'medium' || flow === 'heavy'
}

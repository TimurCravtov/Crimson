import { addDays, diffDays, todayIso } from './dates'
import {
  SYMPTOM_OPTIONS,
  isPeriodFlow,
  type CrimsonData,
  type CyclePhase,
  type CycleStats,
  type DayPrediction,
  type PeriodSpan,
  type SymptomId,
} from './types'

const MIN_VALID_CYCLE = 15
const MAX_VALID_CYCLE = 60
const MAX_VALID_PERIOD = 14

/** Group logged flow days (light/medium/heavy) into period spans, allowing a 1-day gap. */
export function detectPeriods(data: CrimsonData): PeriodSpan[] {
  const periodDates = Object.values(data.logs)
    .filter((log) => isPeriodFlow(log.flow))
    .map((log) => log.date)
    .sort()

  if (!periodDates.length) return []

  const spans: PeriodSpan[] = []
  let start = periodDates[0]
  let end = periodDates[0]

  for (let i = 1; i < periodDates.length; i++) {
    const d = periodDates[i]
    if (diffDays(end, d) <= 2) {
      end = d
    } else {
      spans.push({ start, end, length: diffDays(start, end) + 1, cycleLength: null })
      start = d
      end = d
    }
  }
  spans.push({ start, end, length: diffDays(start, end) + 1, cycleLength: null })

  for (let i = 1; i < spans.length; i++) {
    const gap = diffDays(spans[i - 1].start, spans[i].start)
    spans[i].cycleLength = gap
  }

  return spans
}

function avg(nums: number[]): number {
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length)
}

export function computeCycleStats(data: CrimsonData, today = todayIso()): CycleStats {
  const periods = detectPeriods(data)
  const { defaultCycleLength, defaultPeriodLength, lutealLength, showFertileWindow } = data.settings

  const validCycles = periods
    .map((p) => p.cycleLength)
    .filter((c): c is number => c !== null && c >= MIN_VALID_CYCLE && c <= MAX_VALID_CYCLE)

  const recentCycles = validCycles.slice(-6)
  const isCalculated = recentCycles.length > 0
  const avgCycleLength = isCalculated ? avg(recentCycles) : defaultCycleLength

  const isOnPeriodNow = (p: PeriodSpan) => diffDays(p.start, today) >= 0 && diffDays(today, p.end) >= 0
  const completedPeriodLengths = periods
    .filter((p) => !(periods.length === 1 && isOnPeriodNow(p)))
    .map((p) => p.length)
    .filter((len) => len >= 1 && len <= MAX_VALID_PERIOD)
    .slice(-6)
  const avgPeriodLength = completedPeriodLengths.length > 0 ? avg(completedPeriodLengths) : defaultPeriodLength

  const shortestCycle = validCycles.length ? Math.min(...validCycles) : null
  const longestCycle = validCycles.length ? Math.max(...validCycles) : null
  const cycleVariation =
    shortestCycle !== null && longestCycle !== null ? longestCycle - shortestCycle : null

  const symptomMap = new Map<SymptomId, number>()
  for (const log of Object.values(data.logs)) {
    for (const s of log.symptoms) {
      symptomMap.set(s, (symptomMap.get(s) ?? 0) + 1)
    }
  }
  const symptomCounts = SYMPTOM_OPTIONS.map((opt) => ({
    id: opt.id,
    label: opt.label,
    count: symptomMap.get(opt.id) ?? 0,
  }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)

  const predictedPeriodDates = new Set<string>()
  const fertileDates = new Set<string>()
  const ovulationDates = new Set<string>()

  if (!periods.length) {
    return {
      periods,
      avgCycleLength,
      avgPeriodLength,
      shortestCycle,
      longestCycle,
      cycleVariation,
      hasHistory: false,
      isCalculated: false,
      currentCycleDay: null,
      currentPhase: 'unknown',
      isOnPeriodToday: false,
      periodDayToday: null,
      nextPeriodStart: null,
      nextPeriodEnd: null,
      daysUntilNextPeriod: null,
      isLate: false,
      lateByDays: 0,
      ovulationDate: null,
      fertileStart: null,
      fertileEnd: null,
      isFertileToday: false,
      symptomCounts,
      predictedPeriodDates,
      fertileDates,
      ovulationDates,
    }
  }

  const latest = periods[periods.length - 1]
  const currentCycleDay = diffDays(latest.start, today) >= 0 ? diffDays(latest.start, today) + 1 : 1
  const isOnPeriodToday =
    isPeriodFlow(data.logs[today]?.flow) ||
    (diffDays(latest.start, today) >= 0 && diffDays(today, latest.end) >= 0)
  const periodDayToday = isOnPeriodToday ? Math.max(1, diffDays(latest.start, today) + 1) : null

  // Project next 6 future cycles from the most recent logged period start.
  const nextPeriodStart = addDays(latest.start, avgCycleLength)
  const nextPeriodEnd = addDays(nextPeriodStart, avgPeriodLength - 1)
  const daysUntilNextPeriod = diffDays(today, nextPeriodStart)
  const isLate = !isOnPeriodToday && daysUntilNextPeriod < 0
  const lateByDays = isLate ? Math.abs(daysUntilNextPeriod) : 0

  const ovulationDate = addDays(nextPeriodStart, -lutealLength)
  const fertileStart = addDays(ovulationDate, -5)
  const fertileEnd = addDays(ovulationDate, 1)

  for (let i = 1; i <= 6; i++) {
    const pStart = addDays(latest.start, avgCycleLength * i)
    for (let d = 0; d < avgPeriodLength; d++) {
      const iso = addDays(pStart, d)
      if (!isPeriodFlow(data.logs[iso]?.flow)) {
        predictedPeriodDates.add(iso)
      }
    }
    if (showFertileWindow) {
      const ovu = addDays(pStart, -lutealLength)
      ovulationDates.add(ovu)
      for (let f = -5; f <= 1; f++) {
        fertileDates.add(addDays(ovu, f))
      }
    }
  }

  // Determine current phase
  let currentPhase: CyclePhase = 'follicular'
  const ovuDay = avgCycleLength - lutealLength + 1
  if (isOnPeriodToday || currentCycleDay <= avgPeriodLength) {
    currentPhase = 'menstrual'
  } else if (currentCycleDay >= ovuDay - 2 && currentCycleDay <= ovuDay + 1) {
    currentPhase = 'ovulation'
  } else if (currentCycleDay > ovuDay + 1) {
    currentPhase = 'luteal'
  } else {
    currentPhase = 'follicular'
  }

  const isFertileToday = showFertileWindow && fertileDates.has(today)

  return {
    periods: [...periods].reverse(),
    avgCycleLength,
    avgPeriodLength,
    shortestCycle,
    longestCycle,
    cycleVariation,
    hasHistory: true,
    isCalculated,
    currentCycleDay,
    currentPhase,
    isOnPeriodToday,
    periodDayToday,
    nextPeriodStart,
    nextPeriodEnd,
    daysUntilNextPeriod,
    isLate,
    lateByDays,
    ovulationDate,
    fertileStart,
    fertileEnd,
    isFertileToday,
    symptomCounts,
    predictedPeriodDates,
    fertileDates,
    ovulationDates,
  }
}

export function getDayPrediction(data: CrimsonData, stats: CycleStats, date: string): DayPrediction {
  const log = data.logs[date]
  const loggedFlow = log?.flow ?? 'none'
  const isPeriod = isPeriodFlow(loggedFlow)
  const hasDetails = !!(
    log &&
    (log.flow === 'spotting' || log.symptoms.length > 0 || log.moods.length > 0 || log.note.trim())
  )
  return {
    date,
    loggedFlow,
    isPeriod,
    isPredictedPeriod: !isPeriod && stats.predictedPeriodDates.has(date),
    isFertile: !isPeriod && stats.fertileDates.has(date),
    isOvulation: !isPeriod && stats.ovulationDates.has(date),
    hasDetails,
  }
}

export function phaseMeta(phase: CyclePhase): { label: string; description: string } {
  switch (phase) {
    case 'menstrual':
      return {
        label: 'Menstrual phase',
        description: 'Rest, stay hydrated, and track flow and comfort as your cycle begins.',
      }
    case 'follicular':
      return {
        label: 'Follicular phase',
        description: 'Energy typically builds steadily as your body prepares for ovulation.',
      }
    case 'ovulation':
      return {
        label: 'Ovulation window',
        description: 'Peak fertility window around estimated ovulation day.',
      }
    case 'luteal':
      return {
        label: 'Luteal phase',
        description: 'Winding down toward your next cycle. Good time to note PMS symptoms.',
      }
    default:
      return {
        label: 'Ready to track',
        description: 'Log the first day of your period to start cycle predictions.',
      }
  }
}

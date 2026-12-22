import type { DialDay } from '../ui/CycleDial.svelte'
import { addDays } from './dates'
import { phaseForDay, phaseMeta } from './predictions'

/** One dial entry per day. Without a luteal length only the period is known, so only that is marked. */
export function dialDays(o: {
  cycle: number
  period: number
  current: number
  luteal: number | null
  known: boolean
}): DialDay[] {
  return Array.from({ length: Math.max(o.cycle, o.current) }, (_, i) => {
    const day = i + 1
    const phase = o.luteal === null ? (day <= o.period ? 'menstrual' : 'unknown') : phaseForDay(day, o.cycle, o.period, o.luteal)
    const ovulation = o.luteal === null ? null : o.cycle - o.luteal + 1
    const kind: DialDay['kind'] = !o.known
      ? 'plain'
      : day > o.cycle
        ? 'late'
        : day <= o.period
          ? 'period'
          : ovulation === null
            ? 'plain'
            : day === ovulation
              ? 'ovulation'
              : day >= ovulation - 5 && day <= ovulation + 1
                ? 'fertile'
                : 'plain'
    return { day, phase, kind, label: phase === 'unknown' ? 'Between periods' : phaseMeta(phase).label }
  })
}

export interface UpcomingDate {
  name: string
  date: string
  note: string
  kind: 'period' | 'fertile' | 'ovulation'
}

export function upcomingDates(o: {
  today: string
  nextPeriod: string
  period: number
  cycle: number
  luteal: number | null
}): UpcomingDate[] {
  const items: UpcomingDate[] = [
    { name: 'Period', date: o.nextPeriod, note: `about ${o.period} ${o.period === 1 ? 'day' : 'days'}`, kind: 'period' },
  ]
  if (o.luteal !== null) {
    const thisCycle = addDays(o.nextPeriod, -o.luteal)
    // Once this cycle's ovulation has passed, look at the next one.
    const ovulation = thisCycle < o.today ? addDays(thisCycle, o.cycle) : thisCycle
    items.push(
      { name: 'Fertile window', date: addDays(ovulation, -5), note: '7 days', kind: 'fertile' },
      { name: 'Ovulation', date: ovulation, note: 'estimate', kind: 'ovulation' },
    )
  }
  return items.sort((a, b) => a.date.localeCompare(b.date))
}

/** Pure local-calendar YYYY-MM-DD utilities (avoids UTC timezone off-by-one bugs). */

export function toIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function todayIso(): string {
  return toIso(new Date())
}

export function addDays(iso: string, days: number): string {
  const dt = fromIso(iso)
  dt.setDate(dt.getDate() + days)
  return toIso(dt)
}

export function diffDays(from: string, to: string): number {
  const a = fromIso(from)
  const b = fromIso(to)
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / 86_400_000)
}

export function formatShortDate(iso: string): string {
  return fromIso(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatFullDate(iso: string): string {
  return fromIso(iso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export function formatRelativeDays(iso: string, today = todayIso()): string {
  const diff = diffDays(today, iso)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff > 0) return `In ${diff} days`
  return `${Math.abs(diff)} days ago`
}

export function getMonthGrid(year: number, monthIndex: number, weekStartsOn: 0 | 1 = 1): string[] {
  const first = new Date(year, monthIndex, 1)
  const offset = (first.getDay() - weekStartsOn + 7) % 7
  const start = new Date(year, monthIndex, 1 - offset)
  const days: string[] = []
  for (let i = 0; i < 42; i++) {
    const dt = new Date(start)
    dt.setDate(start.getDate() + i)
    days.push(toIso(dt))
  }
  return days
}

export function weekdayLabels(weekStartsOn: 0 | 1 = 1): string[] {
  const base = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  return weekStartsOn === 1 ? [...base.slice(1), base[0]] : base
}

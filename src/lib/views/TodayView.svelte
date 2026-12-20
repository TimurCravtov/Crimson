<script lang="ts">
  import { formatShortDate, todayIso } from '../cycle/dates'
  import { phaseMeta } from '../cycle/predictions'
  import {
    cycleData,
    loadSampleData,
    setFlow,
    togglePeriodToday,
    useStats,
  } from '../cycle/store.svelte'
  import { FLOW_OPTIONS, MOOD_OPTIONS, SYMPTOM_OPTIONS, isPeriodFlow } from '../cycle/types'
  import Icon from '../ui/Icon.svelte'

  let { onOpenDay, onOpenCalendar }: { onOpenDay: (date: string) => void; onOpenCalendar: () => void } = $props()

  const today = todayIso()
  const stats = $derived(useStats())
  const todayLog = $derived(cycleData.logs[today] ?? { date: today, flow: 'none', symptoms: [], moods: [], note: '' })
  const phase = $derived(phaseMeta(stats.currentPhase))
  const loggedToday = $derived(isPeriodFlow(todayLog.flow))

  // Airy, refined circular dial geometry
  const SIZE = 248
  const CX = SIZE / 2
  const CY = SIZE / 2
  const R = 108
  const STROKE = 8.5

  function polar(angleDeg: number, radius = R) {
    const rad = ((angleDeg - 90) * Math.PI) / 180
    return { x: CX + radius * Math.cos(rad), y: CY + radius * Math.sin(rad) }
  }

  function arcPath(startDeg: number, endDeg: number, radius = R): string {
    const s = polar(startDeg, radius)
    const e = polar(endDeg, radius)
    const span = Math.max(0.5, endDeg - startDeg)
    const largeArc = span > 180 ? 1 : 0
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`
  }

  const totalDays = $derived(Math.max(18, stats.avgCycleLength))
  const dayToDeg = (day: number) => Math.min(358, Math.max(0, ((day - 1) / totalDays) * 360))

  const periodArcEnd = $derived(Math.min(355, (stats.avgPeriodLength / totalDays) * 360))
  const ovuDay = $derived(Math.max(1, totalDays - cycleData.settings.lutealLength + 1))
  const fertileArcStart = $derived(dayToDeg(Math.max(1, ovuDay - 5)))
  const fertileArcEnd = $derived(dayToDeg(Math.min(totalDays, ovuDay + 1.5)))
  const ovuMarker = $derived(polar(dayToDeg(ovuDay)))

  const todayAngle = $derived(
    stats.currentCycleDay !== null
      ? ((Math.min(stats.currentCycleDay, totalDays) - 0.5) / totalDays) * 360
      : 0,
  )
  const todayDot = $derived(polar(todayAngle))

  const headline = $derived.by(() => {
    if (!stats.hasHistory) return 'Ready'
    if (stats.isOnPeriodToday && stats.periodDayToday !== null) return `Day ${stats.periodDayToday}`
    if (stats.isLate) return `+${stats.lateByDays}d`
    if (stats.daysUntilNextPeriod === 0) return 'Today'
    if (stats.daysUntilNextPeriod !== null) return `${stats.daysUntilNextPeriod}d`
    return `Day ${stats.currentCycleDay ?? 1}`
  })

  const subline = $derived.by(() => {
    if (!stats.hasHistory) return 'Log your first period'
    if (stats.isOnPeriodToday) return `Period · Cycle day ${stats.currentCycleDay ?? 1}`
    if (stats.isLate) return 'Period overdue'
    if (stats.daysUntilNextPeriod === 0) return 'Period expected'
    if (stats.daysUntilNextPeriod === 1) return 'Until next period'
    return `Until next period · Day ${stats.currentCycleDay ?? 1}`
  })

  const symptomLabels = $derived(
    todayLog.symptoms
      .map((id) => SYMPTOM_OPTIONS.find((o) => o.id === id)?.label)
      .filter((x): x is string => !!x),
  )
  const moodLabels = $derived(
    todayLog.moods
      .map((id) => MOOD_OPTIONS.find((o) => o.id === id)?.label)
      .filter((x): x is string => !!x),
  )
  const summaryCount = $derived(symptomLabels.length + moodLabels.length + (todayLog.note.trim() ? 1 : 0))
</script>

<div class="today">
  <header class="head-row">
    <h1 class="page-title">Today</h1>
    <span class="date-label">{formatShortDate(today)}</span>
  </header>

  <!-- Open-canvas floating dial (zero outer box clutter) -->
  <section class="hero">
    <div class="dial-wrap">
      <svg viewBox="0 0 {SIZE} {SIZE}" class="dial" aria-label="Cycle progress">
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--surface-strong)" stroke-width={STROKE} />

        {#if stats.hasHistory}
          <path
            d={arcPath(0, periodArcEnd)}
            fill="none"
            stroke="var(--accent)"
            stroke-width={STROKE}
            stroke-linecap="round"
          />

          {#if cycleData.settings.showFertileWindow && fertileArcEnd > fertileArcStart}
            <path
              d={arcPath(fertileArcStart, fertileArcEnd)}
              fill="none"
              stroke="var(--fertile)"
              stroke-width={STROKE}
              stroke-linecap="round"
              opacity="0.72"
            />
            <circle cx={ovuMarker.x} cy={ovuMarker.y} r="3.5" fill="var(--ovulation)" />
          {/if}

          <circle
            cx={todayDot.x}
            cy={todayDot.y}
            r="8"
            fill="var(--bg)"
            stroke={stats.isOnPeriodToday ? 'var(--accent)' : stats.isFertileToday ? 'var(--fertile)' : 'var(--fg)'}
            stroke-width="3"
          />
        {/if}
      </svg>

      <div class="dial-center">
        <span class={['phase-label', stats.isOnPeriodToday && 'period', stats.isFertileToday && !stats.isOnPeriodToday && 'fertile']}>
          {phase.label}
        </span>
        <div class="headline tabular">{headline}</div>
        <div class="subline tabular">{subline}</div>
      </div>
    </div>

    <div class="actions">
      <button class="primary cta" onclick={togglePeriodToday}>
        <Icon name={loggedToday ? 'check' : 'drop'} size={17} />
        {loggedToday ? 'Period logged' : 'Log period'}
      </button>
      <button class="tonal cta-sec" onclick={() => onOpenDay(today)}>
        Log details
      </button>
    </div>

    {#if !stats.hasHistory}
      <div class="hints">
        <button class="text-link" onclick={onOpenCalendar}>Pick past dates</button>
        <span aria-hidden="true">·</span>
        <button class="text-link" onclick={loadSampleData}>Try sample data</button>
      </div>
    {/if}
  </section>

  <!-- Calm open-canvas flow row -->
  <section class="block">
    <h2 class="section-label">Flow</h2>
    <div class="flow-row">
      {#each FLOW_OPTIONS as opt (opt.id)}
        <button
          class={['flow-btn', todayLog.flow === opt.id && 'active']}
          onclick={() => setFlow(today, opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </section>

  <!-- Clean hairline milestone strip -->
  {#if stats.hasHistory}
    <section class="group milestones" aria-label="Upcoming dates">
      <div class="m-cell">
        <span class="m-label">Next period</span>
        <strong class="m-value">{stats.nextPeriodStart ? formatShortDate(stats.nextPeriodStart) : '—'}</strong>
        <span class="m-sub">{stats.isLate ? `${stats.lateByDays}d overdue` : `${stats.avgPeriodLength}d typical`}</span>
      </div>

      {#if cycleData.settings.showFertileWindow}
        <div class="m-cell">
          <span class="m-label fertile">Fertile</span>
          <strong class="m-value">{stats.fertileStart ? formatShortDate(stats.fertileStart) : '—'}</strong>
          <span class="m-sub">{stats.isFertileToday ? 'Active today' : 'Window starts'}</span>
        </div>

        <div class="m-cell">
          <span class="m-label ovu">Ovulation</span>
          <strong class="m-value">{stats.ovulationDate ? formatShortDate(stats.ovulationDate) : '—'}</strong>
          <span class="m-sub">Day {ovuDay}</span>
        </div>
      {/if}
    </section>
  {/if}

  <!-- Native flat journal entry row -->
  <section class="block">
    <h2 class="section-label">Journal</h2>
    <button class="group journal-row" onclick={() => onOpenDay(today)}>
      <div class="j-body">
        {#if summaryCount === 0}
          <span class="j-empty">Add symptoms, mood, or a note</span>
        {:else}
          <div class="tags">
            {#each symptomLabels as label}
              <span class="tag symptom">{label}</span>
            {/each}
            {#each moodLabels as label}
              <span class="tag mood">{label}</span>
            {/each}
          </div>
          {#if todayLog.note.trim()}
            <p class="note-preview">{todayLog.note}</p>
          {/if}
        {/if}
      </div>
      <span class="chevron"><Icon name="chevronRight" size={18} /></span>
    </button>
  </section>
</div>

<style>
  .today {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .head-row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .head-row .page-title {
    margin: 0;
  }
  .date-label {
    font-size: 0.9rem;
    font-weight: 500;
    color: var(--muted);
  }

  .hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.5rem 0 0.25rem;
    gap: 1.25rem;
  }
  .dial-wrap {
    position: relative;
    width: min(248px, 68vw);
    aspect-ratio: 1;
    display: grid;
    place-items: center;
  }
  .dial {
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .dial-center {
    position: absolute;
    inset: 26px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.22rem;
  }
  .phase-label {
    font-size: 0.72rem;
    font-weight: 650;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .phase-label.period {
    color: var(--accent);
  }
  .phase-label.fertile {
    color: var(--fertile);
  }
  .headline {
    font-size: 2.6rem;
    font-weight: 700;
    letter-spacing: -0.04em;
    line-height: 1.05;
  }
  .subline {
    font-size: 0.84rem;
    color: var(--muted);
  }

  .actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
    width: 100%;
  }
  .cta,
  .cta-sec {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    height: 46px;
    padding: 0 1.35rem;
    border-radius: 999px;
    font-size: 0.94rem;
    font-weight: 600;
  }
  .hints {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    margin-top: -0.45rem;
    font-size: 0.84rem;
    color: var(--muted);
  }
  .text-link {
    padding: 0.2rem 0.25rem;
    font-size: 0.84rem;
    color: var(--accent);
    font-weight: 550;
  }

  .block {
    display: flex;
    flex-direction: column;
  }

  .flow-row {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.3rem;
    padding: 0.25rem;
    background: var(--surface);
    border-radius: 16px;
  }
  .flow-btn {
    padding: 0.55rem 0.15rem;
    font-size: 0.78rem;
    font-weight: 550;
    color: var(--muted);
    border-radius: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .flow-btn:hover:not(.active) {
    color: var(--fg);
  }
  .flow-btn.active {
    background: var(--bg);
    color: var(--accent);
    font-weight: 650;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.08);
  }

  .milestones {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    padding: 0.95rem 0;
  }
  .m-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.12rem;
    padding: 0 0.6rem;
    position: relative;
  }
  .m-cell + .m-cell::before {
    content: '';
    position: absolute;
    left: 0;
    top: 12%;
    bottom: 12%;
    width: 1px;
    background: var(--divider);
  }
  .m-label {
    font-size: 0.7rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--accent);
  }
  .m-label.fertile {
    color: var(--fertile);
  }
  .m-label.ovu {
    color: var(--ovulation);
  }
  .m-value {
    font-size: 0.98rem;
    font-weight: 700;
  }
  .m-sub {
    font-size: 0.74rem;
    color: var(--muted);
  }

  .journal-row {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1rem 1rem 1rem 1.1rem;
    text-align: left;
  }
  .journal-row:hover {
    background: var(--surface-strong);
  }
  .j-body {
    flex: 1;
    min-width: 0;
  }
  .j-empty {
    font-size: 0.92rem;
    color: var(--muted);
  }
  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .tag {
    font-size: 0.76rem;
    font-weight: 600;
    padding: 0.22rem 0.58rem;
    border-radius: 999px;
  }
  .tag.symptom {
    color: var(--accent);
    background: var(--accent-soft);
  }
  .tag.mood {
    color: var(--fertile);
    background: var(--fertile-soft);
  }
  .note-preview {
    margin: 0.5rem 0 0;
    font-size: 0.88rem;
    color: var(--fg);
    opacity: 0.86;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .chevron {
    color: var(--muted);
    opacity: 0.65;
    flex-shrink: 0;
  }
</style>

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

  // SVG circular cycle dial geometry
  const SIZE = 260
  const CX = SIZE / 2
  const CY = SIZE / 2
  const R = 104
  const STROKE = 14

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
    if (!stats.hasHistory) return 'Start tracking'
    if (stats.isOnPeriodToday && stats.periodDayToday !== null) return `Period day ${stats.periodDayToday}`
    if (stats.isLate) return `${stats.lateByDays} ${stats.lateByDays === 1 ? 'day' : 'days'} late`
    if (stats.daysUntilNextPeriod === 0) return 'Expected today'
    if (stats.daysUntilNextPeriod === 1) return 'Tomorrow'
    if (stats.daysUntilNextPeriod !== null) return `${stats.daysUntilNextPeriod} days`
    return `Day ${stats.currentCycleDay ?? 1}`
  })

  const subline = $derived.by(() => {
    if (!stats.hasHistory) return 'Log your period start date'
    if (stats.isOnPeriodToday) return `Cycle day ${stats.currentCycleDay ?? 1}`
    if (stats.isLate) return 'Period expected earlier'
    if (stats.daysUntilNextPeriod !== null) return `until next period · Day ${stats.currentCycleDay ?? 1}`
    return phase.label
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
</script>

<div class="today">
  <div class="dial-card">
    <div class="dial-wrap">
      <svg viewBox="0 0 {SIZE} {SIZE}" class="dial" aria-label="Cycle progress dial">
        <!-- Base track -->
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="var(--surface-strong)" stroke-width={STROKE} />

        {#if stats.hasHistory}
          <!-- Menstrual phase arc -->
          <path
            d={arcPath(0, periodArcEnd)}
            fill="none"
            stroke="var(--accent)"
            stroke-width={STROKE}
            stroke-linecap="round"
            opacity="0.88"
          />

          <!-- Fertile window arc -->
          {#if cycleData.settings.showFertileWindow && fertileArcEnd > fertileArcStart}
            <path
              d={arcPath(fertileArcStart, fertileArcEnd)}
              fill="none"
              stroke="var(--fertile)"
              stroke-width={STROKE}
              stroke-linecap="round"
              opacity="0.65"
            />
            <circle cx={ovuMarker.x} cy={ovuMarker.y} r="4.5" fill="var(--ovulation)" />
          {/if}

          <!-- Current day marker -->
          <circle
            cx={todayDot.x}
            cy={todayDot.y}
            r="9.5"
            fill="var(--bg)"
            stroke={stats.isOnPeriodToday ? 'var(--accent)' : stats.isFertileToday ? 'var(--fertile)' : 'var(--fg)'}
            stroke-width="3.5"
          />
        {/if}
      </svg>

      <div class="dial-center">
        <span class="phase-pill" class:period={stats.isOnPeriodToday} class:fertile={stats.isFertileToday && !stats.isOnPeriodToday}>
          {phase.label}
        </span>
        <h2 class="headline tabular">{headline}</h2>
        <p class="subline tabular">{subline}</p>
      </div>
    </div>

    <p class="phase-desc">{phase.description}</p>

    <div class="cta-row">
      <button class="primary cta" onclick={togglePeriodToday}>
        <Icon name="drop" size={18} />
        {loggedToday ? 'Period logged today' : 'Log period today'}
      </button>
      <button class="cta secondary" onclick={() => onOpenDay(today)}>
        <Icon name="note" size={17} />
        Log details
      </button>
    </div>

    {#if !stats.hasHistory}
      <div class="onboarding-links">
        <button class="link-btn" onclick={onOpenCalendar}>Pick past dates in calendar</button>
        <span class="dot">·</span>
        <button class="link-btn" onclick={loadSampleData}>Load sample history</button>
      </div>
    {/if}
  </div>

  <!-- Quick flow picker for today -->
  <section class="card">
    <div class="card-head">
      <h3>Today's flow</h3>
      <span class="card-meta">{formatShortDate(today)}</span>
    </div>
    <div class="flow-strip">
      {#each FLOW_OPTIONS as opt (opt.id)}
        <button
          class="flow-pill"
          class:active={todayLog.flow === opt.id}
          onclick={() => setFlow(today, opt.id)}
        >
          {opt.label}
        </button>
      {/each}
    </div>
  </section>

  <!-- Upcoming milestones -->
  {#if stats.hasHistory}
    <section class="milestones">
      <div class="milestone">
        <span class="m-label">Next period</span>
        <strong class="m-value">{stats.nextPeriodStart ? formatShortDate(stats.nextPeriodStart) : '—'}</strong>
        <span class="m-sub">{stats.isLate ? `${stats.lateByDays}d overdue` : `Est. ${stats.avgPeriodLength} days`}</span>
      </div>

      {#if cycleData.settings.showFertileWindow}
        <div class="milestone fertile">
          <span class="m-label">Fertile window</span>
          <strong class="m-value">
            {stats.fertileStart && stats.fertileEnd
              ? `${formatShortDate(stats.fertileStart)} – ${formatShortDate(stats.fertileEnd)}`
              : '—'}
          </strong>
          <span class="m-sub">{stats.isFertileToday ? 'Active today' : 'Estimated'}</span>
        </div>

        <div class="milestone ovu">
          <span class="m-label">Ovulation</span>
          <strong class="m-value">{stats.ovulationDate ? formatShortDate(stats.ovulationDate) : '—'}</strong>
          <span class="m-sub">Day {ovuDay} of cycle</span>
        </div>
      {/if}
    </section>
  {/if}

  <!-- Today's logged symptoms/moods/note summary -->
  <section class="card clickable" role="button" tabindex="0" onclick={() => onOpenDay(today)} onkeydown={(e) => e.key === 'Enter' && onOpenDay(today)}>
    <div class="card-head">
      <h3>Today's journal</h3>
      <span class="card-meta edit-hint">Edit</span>
    </div>
    {#if symptomLabels.length === 0 && moodLabels.length === 0 && !todayLog.note.trim()}
      <p class="empty-note">No symptoms, moods, or notes logged for today yet. Tap to add.</p>
    {:else}
      <div class="tag-list">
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
  </section>
</div>

<style>
  .today {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .dial-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 1.5rem 1.25rem 1.35rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 24px;
  }
  .dial-wrap {
    position: relative;
    width: min(260px, 72vw);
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
    inset: 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    padding: 0.5rem;
  }
  .phase-pill {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    padding: 0.22rem 0.6rem;
    border-radius: 999px;
    color: var(--muted);
    background: var(--surface-strong);
  }
  .phase-pill.period {
    color: var(--accent);
    background: var(--accent-soft);
  }
  .phase-pill.fertile {
    color: var(--fertile);
    background: var(--fertile-soft);
  }
  .headline {
    margin: 0.35rem 0 0;
    font-size: clamp(1.55rem, 6vw, 1.95rem);
    font-weight: 750;
    letter-spacing: -0.025em;
    line-height: 1.1;
  }
  .subline {
    margin: 0.1rem 0 0;
    font-size: 0.84rem;
    color: var(--muted);
  }
  .phase-desc {
    max-width: 360px;
    margin: 0.85rem 0 1.1rem;
    font-size: 0.88rem;
    color: var(--muted);
  }
  .cta-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.55rem;
    width: 100%;
  }
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-height: 44px;
    padding: 0.6rem 1.25rem;
    border-radius: 999px;
    font-size: 0.92rem;
    font-weight: 600;
  }
  .cta.secondary {
    background: var(--bg);
  }
  .onboarding-links {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.85rem;
    font-size: 0.82rem;
    color: var(--muted);
  }
  .link-btn {
    border: none;
    padding: 0.15rem 0.25rem;
    font-size: 0.82rem;
    color: var(--accent);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .link-btn:hover {
    opacity: 0.8;
  }
  .dot {
    opacity: 0.5;
  }

  .card {
    padding: 1rem 1.15rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
  }
  .card.clickable {
    cursor: pointer;
    transition: border-color 140ms ease;
  }
  .card.clickable:hover {
    border-color: color-mix(in srgb, var(--accent) 40%, transparent);
  }
  .card-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 0.7rem;
  }
  .card-head h3 {
    margin: 0;
    font-size: 0.94rem;
    font-weight: 650;
  }
  .card-meta {
    font-size: 0.8rem;
    color: var(--muted);
  }
  .edit-hint {
    color: var(--accent);
    font-weight: 600;
  }

  .flow-strip {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.35rem;
  }
  .flow-pill {
    padding: 0.5rem 0.25rem;
    font-size: 0.8rem;
    font-weight: 550;
    border-radius: 11px;
    border-color: transparent;
    background: var(--bg);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .flow-pill.active {
    background: var(--accent);
    color: var(--accent-fg);
    font-weight: 650;
  }

  .milestones {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 0.65rem;
  }
  .milestone {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.9rem 1rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 18px;
    border-top: 3px solid var(--accent);
  }
  .milestone.fertile {
    border-top-color: var(--fertile);
  }
  .milestone.ovu {
    border-top-color: var(--ovulation);
  }
  .m-label {
    font-size: 0.74rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .m-value {
    font-size: 1rem;
    font-weight: 700;
  }
  .m-sub {
    font-size: 0.78rem;
    color: var(--muted);
  }

  .empty-note {
    margin: 0;
    font-size: 0.88rem;
    color: var(--muted);
  }
  .tag-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .tag {
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.25rem 0.6rem;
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
    margin: 0.65rem 0 0;
    font-size: 0.88rem;
    color: var(--fg);
    opacity: 0.88;
    white-space: pre-wrap;
  }

  @media (max-width: 420px) {
    .flow-pill {
      font-size: 0.72rem;
      padding: 0.5rem 0.1rem;
    }
  }
</style>

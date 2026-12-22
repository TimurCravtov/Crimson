<script lang="ts">
  import { addDays, diffDays, formatRelativeDays, formatShortDate, fromIso, todayIso } from '../cycle/dates'
  import { phaseForDay, phaseMeta } from '../cycle/predictions'
  import { cycleData, loadScenario, setFlow, toggleMood, togglePeriodToday, useStats } from '../cycle/store.svelte'
  import { MOOD_OPTIONS, SYMPTOM_OPTIONS, isPeriodFlow } from '../cycle/types'
  import CycleDial, { type DialDay } from '../ui/CycleDial.svelte'
  import FlowPicker from '../ui/FlowPicker.svelte'
  import MoodFace from '../ui/MoodFace.svelte'
  import Icon from '../ui/Icon.svelte'

  let { onOpenDay, onOpenCalendar }: { onOpenDay: (date: string) => void; onOpenCalendar: () => void } = $props()

  const today = todayIso()
  const stats = $derived(useStats())
  const showFertile = $derived(cycleData.settings.showFertileWindow)
  const luteal = $derived(cycleData.settings.lutealLength)
  const todayLog = $derived(cycleData.logs[today] ?? { date: today, flow: 'none', symptoms: [], moods: [], note: '' })
  const loggedToday = $derived(isPeriodFlow(todayLog.flow))

  const cycleStart = $derived(stats.periods[0]?.start ?? null)
  const ovuDay = $derived(stats.avgCycleLength - luteal + 1)
  let selected = $state<number | null>(null)

  const days = $derived.by((): DialDay[] => {
    const count = Math.max(stats.avgCycleLength, stats.currentCycleDay ?? 0)
    const periodDays = Math.max(stats.avgPeriodLength, stats.periodDayToday ?? 0)
    return Array.from({ length: count }, (_, i) => {
      const day = i + 1
      const phase = phaseForDay(day, stats.avgCycleLength, periodDays, luteal)
      const kind = !stats.hasHistory
        ? 'plain'
        : day > stats.avgCycleLength
          ? 'late'
          : phase === 'menstrual'
            ? 'period'
            : showFertile && day === ovuDay
              ? 'ovulation'
              : showFertile && day >= ovuDay - 5 && day <= ovuDay + 1
                ? 'fertile'
                : 'plain'
      return { day, phase, kind, label: phaseMeta(phase).label }
    })
  })

  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

  /** What the orb and the sentence under it say, for today or for the day picked on the dial. */
  const view = $derived.by(() => {
    if (!stats.hasHistory || cycleStart === null) {
      return { value: 'Hi', unit: 'nice to meet you', title: 'When did your last period start?', text: 'Log it and this flower starts to fill in.' }
    }
    if (selected !== null) {
      const day = days[selected - 1]
      const date = addDays(cycleStart, selected - 1)
      return {
        value: String(selected),
        unit: 'cycle day',
        title: day.kind === 'late' ? 'Period late' : phaseMeta(day.phase).label,
        text: `${formatShortDate(date)}, ${formatRelativeDays(date).toLowerCase()}`,
      }
    }
    const phase = phaseMeta(stats.currentPhase)
    if (stats.isOnPeriodToday) {
      return { value: String(stats.periodDayToday ?? 1), unit: 'day of period', title: `Day ${stats.periodDayToday ?? 1} of your period`, text: phase.description }
    }
    if (stats.isLate) {
      return {
        value: String(stats.lateByDays),
        unit: stats.lateByDays === 1 ? 'day late' : 'days late',
        title: 'A little later than usual',
        text: `It was expected on ${formatShortDate(stats.nextPeriodStart!)}. A few days either way is common.`,
      }
    }
    const left = stats.daysUntilNextPeriod ?? 0
    return {
      value: String(stats.currentCycleDay ?? 1),
      unit: 'day of cycle',
      title: left === 0 ? 'Your period may start today' : `Period in about ${plural(left, 'day')}`,
      text: phase.description,
    }
  })

  const upcoming = $derived.by(() => {
    if (!stats.nextPeriodStart) return []
    // Once this cycle's ovulation has passed, look at the next one.
    const passed = stats.ovulationDate !== null && stats.ovulationDate < today
    const ovulation = passed ? addDays(stats.ovulationDate!, stats.avgCycleLength) : stats.ovulationDate!
    const items = [
      { name: 'Period', date: stats.nextPeriodStart, note: `about ${plural(stats.avgPeriodLength, 'day')}`, kind: 'period' },
    ]
    if (showFertile) {
      items.push(
        { name: 'Fertile window', date: addDays(ovulation, -5), note: '7 days', kind: 'fertile' },
        { name: 'Ovulation', date: ovulation, note: 'estimate', kind: 'ovulation' },
      )
    }
    return items.sort((a, b) => a.date.localeCompare(b.date))
  })

  const symptoms = $derived(todayLog.symptoms.map((id) => SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id))
  const note = $derived(todayLog.note.trim())

  const heading = fromIso(today).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
</script>

<div class="today">
  <section class="hero">
    <h1>{heading}</h1>
    <div class="dial-wrap">
      <CycleDial {days} today={stats.currentCycleDay} bind:selected value={view.value} unit={view.unit} />
    </div>

    <div class="says" aria-live="polite">
      <h2>{view.title}</h2>
      <p>{view.text}</p>
    </div>

    <div class="actions">
      {#if selected !== null && cycleStart}
        <button class="primary cta" onclick={() => onOpenDay(addDays(cycleStart, selected! - 1))}>Open this day</button>
        <button class="tonal cta" onclick={() => (selected = null)}>Back to today</button>
      {:else}
        <button class={[loggedToday ? 'tonal' : 'primary', 'cta']} onclick={togglePeriodToday}>
          <Icon name={loggedToday ? 'check' : 'drop'} size={18} />
          {loggedToday ? 'Period logged' : 'Log period'}
        </button>
        {#if stats.hasHistory}
          <button class="tonal cta" onclick={() => onOpenDay(today)}>Add details</button>
        {:else}
          <button class="tonal cta" onclick={onOpenCalendar}>Pick past dates</button>
        {/if}
      {/if}
    </div>
    {#if !stats.hasHistory}
      <button class="text-link" onclick={() => loadScenario('luteal')}>Fill with mock data</button>
    {/if}
  </section>

  <div class="side">
    <section>
      <h2 class="section-label">How do you feel today?</h2>
      <div class="moods">
        {#each MOOD_OPTIONS as opt (opt.id)}
          <button aria-pressed={todayLog.moods.includes(opt.id)} onclick={() => toggleMood(today, opt.id)}>
            <MoodFace mood={opt.id} size={46} />
            {opt.label}
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h2 class="section-label">Flow today</h2>
      <div class="panel"><FlowPicker value={todayLog.flow} onPick={(flow) => setFlow(today, flow)} /></div>
    </section>

    {#if upcoming.length}
      <section>
        <h2 class="section-label">Coming up</h2>
        <ul class="group upcoming">
          {#each upcoming as item (item.name)}
            <li>
              <i class={['mark', item.kind]}></i>
              <span class="what"><strong>{item.name}</strong><span>{item.note}</span></span>
              <span class="when">
                <strong>{formatShortDate(item.date)}</strong>
                <span>{diffDays(today, item.date) < 0 ? (item.kind === 'period' ? 'late' : 'now') : formatRelativeDays(item.date).toLowerCase()}</span>
              </span>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section>
      <h2 class="section-label">Symptoms and notes</h2>
      <button class="journal" onclick={() => onOpenDay(today)}>
        <span class="j-body">
          {#if !symptoms.length && !note}
            <span class="j-empty">Anything to remember about today?</span>
          {:else}
            <span class="tags">
              {#each symptoms as label (label)}<span class="tag symptom">{label}</span>{/each}
            </span>
            {#if note}<span class="note">{note}</span>{/if}
          {/if}
        </span>
        <Icon name="plus" size={20} />
      </button>
    </section>
  </div>
</div>

<style>
  .today {
    display: grid;
    gap: 2rem;
  }
  .hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  h1 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: var(--muted);
  }
  .dial-wrap {
    width: min(100%, 372px);
    padding: 0.4rem 0.6rem 0;
  }
  .says {
    min-height: 5rem;
    max-width: 21rem;
    margin-top: 0.6rem;
  }
  .says h2 {
    margin: 0;
    font-family: var(--display);
    font-size: 1.75rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    line-height: 1.15;
    text-wrap: balance;
  }
  .says p {
    margin: 0.3rem 0 0;
    color: var(--muted);
    text-wrap: balance;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.6rem;
    width: min(100%, 372px);
    margin-top: 1rem;
  }
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    height: 50px;
    padding: 0 0.75rem;
    border-radius: 999px;
    font-weight: 650;
  }
  .text-link {
    margin-top: 0.5rem;
    color: var(--accent-ink);
    font-weight: 600;
  }
  .side {
    display: grid;
    align-content: center;
    gap: 2rem;
    min-width: 0;
  }
  .upcoming {
    margin: 0;
    list-style: none;
  }
  .upcoming li {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    padding: 0.7rem 0;
  }
  .what,
  .when {
    display: flex;
    flex-direction: column;
    line-height: 1.35;
  }
  .when {
    margin-left: auto;
    text-align: right;
  }
  .what span,
  .when span {
    font-size: 0.87rem;
    color: var(--muted);
  }
  /* The same drop, filled the way each kind of day is drawn on the dial */
  .mark {
    width: 16px;
    height: 16px;
    margin: 0 2px;
    border-radius: 0 50% 50% 50%;
    rotate: 45deg;
    background: var(--blush);
  }
  .mark.period {
    background: var(--accent);
  }
  .mark.ovulation {
    background: var(--blush-strong);
  }
  .moods {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.9rem 0.25rem;
  }
  .moods button {
    display: grid;
    justify-items: center;
    gap: 0.4rem;
    padding: 0;
    font-size: 0.87rem;
    font-weight: 550;
    color: var(--muted);
    --face: var(--surface);
  }
  .moods button:hover {
    --face: var(--surface-strong);
  }
  .moods button[aria-pressed='true'] {
    color: var(--accent-ink);
    font-weight: 700;
    --face: var(--blush);
    --face-line: var(--accent-ink);
  }
  .panel {
    padding: 0.4rem;
    border-radius: 26px;
    background: var(--surface);
  }
  .journal {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    padding: 1.05rem 1.2rem;
    border-radius: 26px;
    background: var(--surface);
    text-align: left;
  }
  .journal:hover {
    background: var(--surface-strong);
  }
  .j-body {
    flex: 1;
    min-width: 0;
  }
  .j-empty {
    color: var(--muted);
  }
  .note {
    display: block;
    margin-top: 0.55rem;
  }
  @media (min-width: 820px) {
    .today {
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
      gap: 3rem;
      align-items: center;
      min-height: 100%;
    }
  }
</style>

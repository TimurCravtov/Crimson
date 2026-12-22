<script lang="ts">
  import { diffDays, formatFullDate, formatMonthYear, fromIso, getMonthGrid, todayIso, weekdayLabels } from '../cycle/dates'
  import { getDayPrediction } from '../cycle/predictions'
  import { cycleData, useStats } from '../cycle/store.svelte'
  import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../cycle/types'
  import { phaseForDay, phaseMeta } from '../cycle/predictions'
  import Icon from '../ui/Icon.svelte'

  let { onOpenDay }: { onOpenDay: (date: string) => void } = $props()

  const today = todayIso()
  const now = new Date()
  let year = $state(now.getFullYear())
  let month = $state(now.getMonth())
  let selectedDate = $state(today)

  const stats = $derived(useStats())
  const weekdays = $derived(weekdayLabels(cycleData.settings.weekStartsOn))
  const monthPrefix = $derived(`${year}-${String(month + 1).padStart(2, '0')}-`)
  type Kind = 'period' | 'predicted' | 'fertile' | 'plain'
  const days = $derived.by(() => {
    const cells = getMonthGrid(year, month, cycleData.settings.weekStartsOn).map((iso) => {
      const pred = getDayPrediction(cycleData, stats, iso)
      const kind: Kind = pred.isPeriod
        ? 'period'
        : pred.isPredictedPeriod
          ? 'predicted'
          : pred.isFertile || pred.isOvulation
            ? 'fertile'
            : 'plain'
      return { iso, dayNum: Number(iso.slice(8, 10)), inMonth: iso.startsWith(monthPrefix), pred, kind }
    })
    // Neighbouring days of one kind join into a single band, broken at the edges of the week.
    const joined = cells.map((cell, i) => ({
      ...cell,
      start: i % 7 === 0 || cells[i - 1].kind !== cell.kind,
      end: i % 7 === 6 || cells[i + 1].kind !== cell.kind,
    }))
    return joined.slice(0, joined.slice(35).some((d) => d.inMonth) ? 42 : 35)
  })

  const selectedLog = $derived(
    cycleData.logs[selectedDate] ?? { date: selectedDate, flow: 'none', symptoms: [], moods: [], note: '' },
  )
  const selectedPred = $derived(getDayPrediction(cycleData, stats, selectedDate))

  const status = $derived.by(() => {
    if (selectedPred.isPeriod) return `Period, ${selectedPred.loggedFlow} flow`
    if (selectedPred.isPredictedPeriod) return 'Period predicted'
    if (selectedPred.isOvulation) return 'Ovulation, estimated'
    if (selectedPred.isFertile) return 'Fertile window'
    if (selectedLog.flow === 'spotting') return 'Spotting'
    return cycleDay
      ? phaseMeta(phaseForDay(cycleDay, stats.avgCycleLength, stats.avgPeriodLength, cycleData.settings.lutealLength)).label
      : 'Nothing logged'
  })
  /** Cycle day of the selected date, counted from the logged period before it. */
  const cycleDay = $derived.by(() => {
    const from = stats.periods.find((p) => p.start <= selectedDate)
    if (!from) return null
    const day = diffDays(from.start, selectedDate) + 1
    return from === stats.periods[0] && day > stats.avgCycleLength ? null : day
  })
  const isCurrentMonth = $derived(today.startsWith(monthPrefix))
  const selectedName = $derived(
    fromIso(selectedDate).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }),
  )

  function prevMonth() {
    if (month === 0) {
      month = 11
      year -= 1
    } else month -= 1
  }

  function nextMonth() {
    if (month === 11) {
      month = 0
      year += 1
    } else month += 1
  }

  function jumpToday() {
    const d = new Date()
    year = d.getFullYear()
    month = d.getMonth()
    selectedDate = today
  }

  function pickDate(iso: string) {
    selectedDate = iso
    if (!iso.startsWith(monthPrefix)) {
      const [y, m] = iso.split('-').map(Number)
      year = y
      month = m - 1
    }
  }
</script>

<div class="calendar-view">
  <section class="month">
    <header>
      <h1 class="page-title">{formatMonthYear(year, month)}</h1>
      {#if !isCurrentMonth}
        <button class="tonal jump" onclick={jumpToday}>Today</button>
      {/if}
      <button class="arrow" aria-label="Previous month" onclick={prevMonth}><Icon name="chevronLeft" size={22} /></button>
      <button class="arrow" aria-label="Next month" onclick={nextMonth}><Icon name="chevronRight" size={22} /></button>
    </header>

    <div class="weekdays" aria-hidden="true">
      {#each weekdays as wd, i (i)}<span>{wd}</span>{/each}
    </div>

    <div class="grid">
      {#each days as d (d.iso)}
        <button
          class={[
            'cell',
            d.kind,
            d.pred.loggedFlow,
            !d.inMonth && 'outside',
            d.start && 'start',
            d.end && 'end',
            d.iso === today && 'today',
            d.iso === selectedDate && 'selected',
            d.pred.isOvulation && 'ovulation',
          ]}
          aria-label={formatFullDate(d.iso)}
          aria-pressed={d.iso === selectedDate}
          onclick={() => pickDate(d.iso)}
          ondblclick={() => onOpenDay(d.iso)}
        >
          <span class="num tabular">{d.dayNum}</span>
          {#if d.pred.hasDetails}<i class="dot"></i>{/if}
        </button>
      {/each}
    </div>

    <div class="legend">
      <span><i class="sw period"></i>Period, light to heavy</span>
      <span><i class="sw predicted"></i>Predicted</span>
      {#if cycleData.settings.showFertileWindow}
        <span><i class="sw fertile"></i>Fertile</span>
        <span><i class="sw ovulation"></i>Ovulation</span>
      {/if}
    </div>
  </section>

  <section class="inspector">
    <div class="day">
      <span class="big tabular">{Number(selectedDate.slice(8))}</span>
      <div>
        <h2>{status}</h2>
        <p>{selectedName}{cycleDay ? `, cycle day ${cycleDay}` : ''}</p>
      </div>
    </div>

    {#if selectedLog.symptoms.length || selectedLog.moods.length}
      <div class="tags">
        {#each selectedLog.symptoms as id (id)}
          <span class="tag symptom">{SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
        {/each}
        {#each selectedLog.moods as id (id)}
          <span class="tag mood">{MOOD_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
        {/each}
      </div>
    {/if}
    {#if selectedLog.note.trim()}<p class="note">{selectedLog.note}</p>{/if}

    <button class="primary edit" onclick={() => onOpenDay(selectedDate)}>
      {selectedPred.isPeriod || selectedPred.hasDetails ? 'Edit this day' : 'Log this day'}
    </button>
  </section>
</div>

<style>
  .calendar-view {
    display: grid;
    gap: 1.75rem;
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    min-height: 44px;
    margin-bottom: 1rem;
  }
  .page-title {
    flex: 1;
    font-size: clamp(1.6rem, 7.4vw, 2.05rem);
    white-space: nowrap;
  }
  .jump {
    padding: 0.4rem 0.8rem;
    border-radius: 999px;
    font-size: 0.9rem;
  }
  .arrow {
    display: grid;
    place-items: center;
    width: 40px;
    height: 44px;
    padding: 0;
  }
  .arrow:hover {
    background: var(--surface);
  }
  .weekdays,
  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .weekdays {
    padding-bottom: 0.4rem;
    text-align: center;
    font-size: 0.87rem;
    font-weight: 600;
    color: var(--muted);
  }
  .grid {
    row-gap: 12px;
  }
  .cell {
    --r: 20px;
    position: relative;
    display: grid;
    place-items: center;
    height: 40px;
    padding: 0;
    border-radius: 0;
    font-weight: 600;
  }
  .cell:active:not(:disabled) {
    transform: none;
  }
  .cell.start {
    border-start-start-radius: var(--r);
    border-end-start-radius: var(--r);
  }
  .cell.end {
    border-start-end-radius: var(--r);
    border-end-end-radius: var(--r);
  }
  .cell.period {
    color: #fff;
  }
  .cell.period .num {
    background: var(--accent);
  }
  .cell.period.light .num {
    background: var(--flow-light);
  }
  .cell.period.medium .num {
    background: var(--flow-medium);
  }
  .cell.predicted .num {
    border: 1.5px dashed var(--accent-ink);
    color: var(--accent-ink);
  }
  .cell.fertile {
    background: var(--fertile);
  }
  .cell.outside:not(.selected) {
    opacity: 0.32;
  }
  .cell:hover .num {
    box-shadow: inset 0 0 0 2px var(--mark);
  }
  .num {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
  }
  .cell.today:not(.period) .num {
    font-weight: 800;
    color: var(--accent-ink);
  }
  .cell.ovulation:not(.period) .num {
    background: var(--ovulation);
    color: #262626;
  }
  .cell.selected .num {
    outline: 2px solid var(--fg);
    outline-offset: 2px;
  }
  .dot {
    position: absolute;
    bottom: 7px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.1rem;
    margin-top: 1.1rem;
    font-size: 0.87rem;
    color: var(--muted);
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .sw {
    width: 26px;
    height: 13px;
    border-radius: 999px;
  }
  .sw.period {
    background: linear-gradient(
      90deg,
      var(--flow-light) 33%,
      var(--flow-medium) 33% 66%,
      var(--accent) 66%
    );
  }
  .sw.predicted {
    width: 14px;
    height: 14px;
    border: 1.5px dashed var(--accent-ink);
  }
  .sw.fertile {
    background: var(--fertile);
  }
  .sw.ovulation {
    width: 14px;
    height: 14px;
    background: var(--ovulation);
  }

  .inspector {
    display: grid;
    align-content: start;
    gap: 1rem;
    padding: 1.2rem;
    border-radius: 28px;
    background: var(--surface);
  }
  .day {
    display: flex;
    align-items: center;
    gap: 1rem;
  }
  .big {
    min-width: 3.4rem;
    font-family: var(--display);
    font-size: 3.2rem;
    font-weight: 500;
    line-height: 0.85;
    text-align: center;
  }
  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
  }
  .day p,
  .note {
    margin: 0;
  }
  .day p {
    color: var(--muted);
  }
  .edit {
    height: 48px;
    border-radius: 999px;
  }
  @media (min-width: 820px) {
    .calendar-view {
      grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
      gap: 2.5rem;
      align-items: start;
    }
    .cell {
      --r: 24px;
      height: 48px;
    }
    .num {
      width: 48px;
      height: 48px;
    }
    .inspector {
      margin-top: 60px;
    }
  }
</style>

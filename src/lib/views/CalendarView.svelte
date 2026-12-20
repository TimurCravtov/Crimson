<script lang="ts">
  import { formatFullDate, formatMonthYear, getMonthGrid, todayIso, weekdayLabels } from '../cycle/dates'
  import { getDayPrediction } from '../cycle/predictions'
  import { cycleData, useStats } from '../cycle/store.svelte'
  import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../cycle/types'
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
  const days = $derived(
    getMonthGrid(year, month, cycleData.settings.weekStartsOn).map((iso) => ({
      iso,
      dayNum: Number(iso.slice(8, 10)),
      inMonth: iso.startsWith(monthPrefix),
      isToday: iso === today,
      isSelected: iso === selectedDate,
      pred: getDayPrediction(cycleData, stats, iso),
    })),
  )

  const selectedLog = $derived(
    cycleData.logs[selectedDate] ?? { date: selectedDate, flow: 'none', symptoms: [], moods: [], note: '' },
  )
  const selectedPred = $derived(getDayPrediction(cycleData, stats, selectedDate))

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
  <header class="head-row">
    <h1 class="page-title">{formatMonthYear(year, month)}</h1>
    <div class="nav">
      <button class="today-pill tonal" onclick={jumpToday}>Today</button>
      <button class="arrow" aria-label="Previous month" onclick={prevMonth}>
        <Icon name="chevronLeft" size={20} />
      </button>
      <button class="arrow" aria-label="Next month" onclick={nextMonth}>
        <Icon name="chevronRight" size={20} />
      </button>
    </div>
  </header>

  <div class="weekdays">
    {#each weekdays as wd, i (i)}
      <span>{wd}</span>
    {/each}
  </div>

  <div class="grid">
    {#each days as d (d.iso)}
      <button
        class={[
          'cell',
          !d.inMonth && 'outside',
          d.isToday && 'today',
          d.isSelected && 'selected',
          d.pred.isPeriod && 'period',
          d.pred.loggedFlow === 'light' && 'light',
          d.pred.loggedFlow === 'medium' && 'medium',
          d.pred.loggedFlow === 'heavy' && 'heavy',
          d.pred.isPredictedPeriod && 'predicted',
          cycleData.settings.showFertileWindow && d.pred.isFertile && 'fertile',
          cycleData.settings.showFertileWindow && d.pred.isOvulation && 'ovulation',
        ]}
        aria-label={formatFullDate(d.iso)}
        onclick={() => pickDate(d.iso)}
        ondblclick={() => onOpenDay(d.iso)}
      >
        <span class="num tabular">{d.dayNum}</span>
        {#if d.pred.hasDetails}
          <span class={['dot', d.pred.loggedFlow === 'spotting' && 'spotting']}></span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="legend">
    <span><i class="sw period"></i>Period</span>
    <span><i class="sw predicted"></i>Predicted</span>
    {#if cycleData.settings.showFertileWindow}
      <span><i class="sw fertile"></i>Fertile</span>
      <span><i class="sw ovulation"></i>Ovulation</span>
    {/if}
  </div>

  <!-- Minimal native selected-day row -->
  <section class="group inspector">
    <div class="insp-top">
      <div>
        <h3>{formatFullDate(selectedDate)}</h3>
        <p class="status">
          {#if selectedPred.isPeriod}
            Period · {selectedPred.loggedFlow} flow
          {:else if selectedPred.isPredictedPeriod}
            Predicted period
          {:else if cycleData.settings.showFertileWindow && selectedPred.isOvulation}
            Estimated ovulation
          {:else if cycleData.settings.showFertileWindow && selectedPred.isFertile}
            Fertile window
          {:else if selectedLog.flow === 'spotting'}
            Spotting logged
          {:else}
            Nothing logged
          {/if}
        </p>
      </div>
      <button class="primary edit-btn" onclick={() => onOpenDay(selectedDate)}>
        {selectedPred.isPeriod || selectedPred.hasDetails ? 'Edit' : 'Log'}
      </button>
    </div>

    {#if selectedLog.symptoms.length > 0 || selectedLog.moods.length > 0 || selectedLog.note.trim()}
      <div class="insp-details">
        <div class="tags">
          {#each selectedLog.symptoms as id}
            <span class="tag symptom">{SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
          {/each}
          {#each selectedLog.moods as id}
            <span class="tag mood">{MOOD_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
          {/each}
        </div>
        {#if selectedLog.note.trim()}
          <p class="note">{selectedLog.note}</p>
        {/if}
      </div>
    {/if}
  </section>
</div>

<style>
  .calendar-view {
    display: flex;
    flex-direction: column;
    gap: 1.15rem;
  }
  .head-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .head-row .page-title {
    margin: 0;
    font-size: 1.5rem;
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 0.15rem;
  }
  .today-pill {
    padding: 0.35rem 0.78rem;
    border-radius: 999px;
    font-size: 0.8rem;
    font-weight: 600;
    margin-right: 0.15rem;
  }
  .arrow {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border-radius: 50%;
    color: var(--muted);
  }
  .arrow:hover {
    background: var(--surface);
    color: var(--fg);
  }

  .weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-size: 0.72rem;
    font-weight: 650;
    color: var(--muted);
    margin-bottom: -0.55rem;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.32rem 0.2rem;
    justify-items: center;
  }

  .cell {
    position: relative;
    width: min(46px, 12.2vw);
    height: min(46px, 12.2vw);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0;
    border-radius: 50%;
    font-size: 0.92rem;
    font-weight: 500;
    color: var(--fg);
  }
  .cell.outside {
    opacity: 0.28;
  }
  .cell.fertile {
    background: var(--fertile-soft);
    color: var(--fertile);
    font-weight: 600;
  }
  .cell.ovulation {
    box-shadow: inset 0 0 0 1.5px var(--ovulation);
    color: var(--ovulation);
    font-weight: 700;
  }
  .cell.predicted {
    background: var(--accent-soft);
    color: var(--accent);
    box-shadow: inset 0 0 0 1.25px color-mix(in srgb, var(--accent) 45%, transparent);
    font-weight: 600;
  }
  .cell.period {
    color: var(--accent-fg);
    font-weight: 700;
    box-shadow: none;
  }
  .cell.period.light {
    background: color-mix(in srgb, var(--accent) 62%, var(--bg));
  }
  .cell.period.medium {
    background: color-mix(in srgb, var(--accent) 84%, var(--bg));
  }
  .cell.period.heavy {
    background: var(--accent);
  }
  .cell.today:not(.period) .num {
    font-weight: 800;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-thickness: 2px;
  }
  .cell.selected {
    outline: 2px solid var(--fg);
    outline-offset: 2px;
  }

  .dot {
    position: absolute;
    bottom: 6px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.65;
  }
  .dot.spotting {
    background: var(--accent);
    opacity: 1;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem 1.05rem;
    font-size: 0.75rem;
    color: var(--muted);
    padding: 0.15rem 0;
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .sw {
    display: inline-block;
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }
  .sw.period {
    background: var(--accent);
  }
  .sw.predicted {
    background: var(--accent-soft);
    box-shadow: inset 0 0 0 1.2px color-mix(in srgb, var(--accent) 50%, transparent);
  }
  .sw.fertile {
    background: var(--fertile-soft);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fertile) 50%, transparent);
  }
  .sw.ovulation {
    box-shadow: inset 0 0 0 1.5px var(--ovulation);
  }

  .inspector {
    padding: 1rem 1.1rem;
  }
  .insp-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .insp-top h3 {
    margin: 0;
    font-size: 0.96rem;
    font-weight: 650;
  }
  .status {
    margin: 0.1rem 0 0;
    font-size: 0.84rem;
    color: var(--muted);
  }
  .edit-btn {
    border-radius: 999px;
    padding: 0.45rem 1.15rem;
    font-size: 0.86rem;
    flex-shrink: 0;
  }
  .insp-details {
    margin-top: 0.85rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--divider);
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
  .note {
    margin: 0.55rem 0 0;
    font-size: 0.88rem;
    white-space: pre-wrap;
  }
</style>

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
  const grid = $derived(getMonthGrid(year, month, cycleData.settings.weekStartsOn))
  const weekdays = $derived(weekdayLabels(cycleData.settings.weekStartsOn))
  const monthPrefix = $derived(`${year}-${String(month + 1).padStart(2, '0')}-`)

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
  <div class="cal-card">
    <div class="cal-header">
      <h2>{formatMonthYear(year, month)}</h2>
      <div class="cal-nav">
        <button class="today-btn" onclick={jumpToday}>Today</button>
        <button class="icon-btn" aria-label="Previous month" onclick={prevMonth}>
          <Icon name="chevronLeft" size={18} />
        </button>
        <button class="icon-btn" aria-label="Next month" onclick={nextMonth}>
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
    </div>

    <div class="weekdays">
      {#each weekdays as wd, i (i)}
        <span>{wd}</span>
      {/each}
    </div>

    <div class="grid">
      {#each grid as iso (iso)}
        {@const pred = getDayPrediction(cycleData, stats, iso)}
        {@const inMonth = iso.startsWith(monthPrefix)}
        {@const isToday = iso === today}
        {@const isSelected = iso === selectedDate}
        {@const dayNum = Number(iso.slice(8, 10))}
        <button
          class="cell"
          class:outside={!inMonth}
          class:today={isToday}
          class:selected={isSelected}
          class:period={pred.isPeriod}
          class:light={pred.loggedFlow === 'light'}
          class:medium={pred.loggedFlow === 'medium'}
          class:heavy={pred.loggedFlow === 'heavy'}
          class:predicted={pred.isPredictedPeriod}
          class:fertile={cycleData.settings.showFertileWindow && pred.isFertile}
          class:ovulation={cycleData.settings.showFertileWindow && pred.isOvulation}
          aria-label={formatFullDate(iso)}
          onclick={() => pickDate(iso)}
          ondblclick={() => onOpenDay(iso)}
        >
          <span class="num tabular">{dayNum}</span>
          {#if pred.hasDetails}
            <span class="detail-dot" class:spotting={pred.loggedFlow === 'spotting'}></span>
          {/if}
        </button>
      {/each}
    </div>

    <div class="legend">
      <span><i class="sw period"></i>Logged</span>
      <span><i class="sw predicted"></i>Predicted</span>
      {#if cycleData.settings.showFertileWindow}
        <span><i class="sw fertile"></i>Fertile</span>
        <span><i class="sw ovulation"></i>Ovulation</span>
      {/if}
      <span><i class="sw note"></i>Symptoms / note</span>
    </div>
  </div>

  <!-- Selected day inspector card -->
  <div class="inspector">
    <div class="insp-head">
      <div>
        <h3>{formatFullDate(selectedDate)}</h3>
        <p class="insp-status">
          {#if selectedPred.isPeriod}
            Period · {selectedPred.loggedFlow} flow
          {:else if selectedPred.isPredictedPeriod}
            Predicted period day
          {:else if cycleData.settings.showFertileWindow && selectedPred.isOvulation}
            Estimated ovulation day
          {:else if cycleData.settings.showFertileWindow && selectedPred.isFertile}
            Fertile window
          {:else if selectedLog.flow === 'spotting'}
            Spotting logged
          {:else}
            No period logged
          {/if}
        </p>
      </div>
      <button class="primary edit-btn" onclick={() => onOpenDay(selectedDate)}>
        {selectedPred.isPeriod || selectedPred.hasDetails ? 'Edit day' : 'Log day'}
      </button>
    </div>

    {#if selectedLog.symptoms.length > 0 || selectedLog.moods.length > 0 || selectedLog.note.trim()}
      <div class="insp-tags">
        {#each selectedLog.symptoms as id}
          <span class="tag symptom">{SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
        {/each}
        {#each selectedLog.moods as id}
          <span class="tag mood">{MOOD_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
        {/each}
      </div>
      {#if selectedLog.note.trim()}
        <p class="insp-note">{selectedLog.note}</p>
      {/if}
    {/if}
  </div>
</div>

<style>
  .calendar-view {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .cal-card {
    padding: 1.1rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 24px;
  }
  .cal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.85rem;
  }
  .cal-header h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
    letter-spacing: -0.015em;
  }
  .cal-nav {
    display: flex;
    align-items: center;
    gap: 0.25rem;
  }
  .today-btn {
    padding: 0.3rem 0.7rem;
    font-size: 0.8rem;
    font-weight: 600;
    border-radius: 999px;
    margin-right: 0.2rem;
    background: var(--bg);
  }
  .icon-btn {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 50%;
    border-color: transparent;
  }
  .icon-btn:hover {
    background: color-mix(in srgb, var(--fg) 8%, transparent);
    color: var(--fg);
  }

  .weekdays {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    text-align: center;
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--muted);
    margin-bottom: 0.4rem;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 0.28rem;
  }

  .cell {
    position: relative;
    aspect-ratio: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 1.5px solid transparent;
    border-radius: 13px;
    background: transparent;
    font-size: 0.9rem;
    font-weight: 500;
  }
  .cell.outside {
    opacity: 0.34;
  }
  .cell.fertile {
    background: var(--fertile-soft);
    color: var(--fertile);
    font-weight: 600;
  }
  .cell.ovulation {
    border-color: var(--ovulation);
    color: var(--ovulation);
    font-weight: 700;
  }
  .cell.predicted {
    border-style: dashed;
    border-color: color-mix(in srgb, var(--accent) 68%, transparent);
    background: color-mix(in srgb, var(--accent) 8%, transparent);
    color: var(--accent);
    font-weight: 600;
  }
  .cell.period {
    color: var(--accent-fg);
    font-weight: 700;
    border-color: transparent;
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
  .cell.today .num {
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-thickness: 2px;
    font-weight: 800;
  }
  .cell.selected {
    box-shadow: 0 0 0 2px var(--fg);
    z-index: 1;
  }
  .detail-dot {
    position: absolute;
    bottom: 5px;
    width: 4.5px;
    height: 4.5px;
    border-radius: 50%;
    background: var(--fg);
    opacity: 0.65;
  }
  .cell.period .detail-dot {
    background: var(--accent-fg);
    opacity: 0.9;
  }
  .detail-dot.spotting {
    background: var(--accent);
    opacity: 0.95;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem 0.95rem;
    margin-top: 0.95rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
    font-size: 0.75rem;
    color: var(--muted);
  }
  .legend span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .sw {
    display: inline-block;
    width: 11px;
    height: 11px;
    border-radius: 4px;
  }
  .sw.period {
    background: var(--accent);
  }
  .sw.predicted {
    border: 1.5px dashed var(--accent);
    background: var(--accent-soft);
  }
  .sw.fertile {
    background: var(--fertile-soft);
    border: 1px solid color-mix(in srgb, var(--fertile) 45%, transparent);
  }
  .sw.ovulation {
    border: 1.5px solid var(--ovulation);
  }
  .sw.note {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--fg);
    opacity: 0.65;
  }

  .inspector {
    padding: 1rem 1.15rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
  }
  .insp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .insp-head h3 {
    margin: 0;
    font-size: 0.98rem;
    font-weight: 650;
  }
  .insp-status {
    margin: 0.15rem 0 0;
    font-size: 0.84rem;
    color: var(--muted);
  }
  .edit-btn {
    border-radius: 999px;
    padding: 0.5rem 1.1rem;
    font-size: 0.88rem;
    flex-shrink: 0;
  }
  .insp-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    margin-top: 0.8rem;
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
  .insp-note {
    margin: 0.65rem 0 0;
    font-size: 0.88rem;
    white-space: pre-wrap;
  }
</style>

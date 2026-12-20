<script lang="ts">
  import { formatShortDate } from '../cycle/dates'
  import { loadSampleData, useStats } from '../cycle/store.svelte'

  let { onOpenDay, onOpenCalendar }: { onOpenDay: (date: string) => void; onOpenCalendar: () => void } = $props()

  const stats = $derived(useStats())

  // Recent completed cycles in chronological order for the bar chart
  const chartCycles = $derived(
    stats.periods
      .filter((p) => p.cycleLength !== null && p.cycleLength >= 15 && p.cycleLength <= 60)
      .slice(0, 8)
      .reverse(),
  )

  const maxCycle = $derived(Math.max(stats.avgCycleLength + 4, ...chartCycles.map((c) => c.cycleLength ?? 28), 32))
  const minBar = 10
  const maxSymptomCount = $derived(Math.max(1, ...stats.symptomCounts.map((s) => s.count)))
</script>

<div class="insights">
  <div class="stat-grid">
    <div class="stat">
      <span class="label">Avg cycle</span>
      <strong class="value tabular">{stats.avgCycleLength}<small>d</small></strong>
      <span class="meta">{stats.isCalculated ? 'From history' : 'Default'}</span>
    </div>
    <div class="stat">
      <span class="label">Avg period</span>
      <strong class="value tabular">{stats.avgPeriodLength}<small>d</small></strong>
      <span class="meta">{stats.hasHistory ? `${stats.periods.length} logged` : 'Default'}</span>
    </div>
    <div class="stat">
      <span class="label">Variation</span>
      <strong class="value tabular">{stats.cycleVariation !== null ? `±${stats.cycleVariation}` : '—'}<small>{stats.cycleVariation !== null ? 'd' : ''}</small></strong>
      <span class="meta">
        {stats.shortestCycle !== null && stats.longestCycle !== null
          ? `${stats.shortestCycle}–${stats.longestCycle} days`
          : 'Need 2+ cycles'}
      </span>
    </div>
  </div>

  {#if !stats.hasHistory}
    <section class="card empty">
      <h3>No history yet</h3>
      <p>Log a couple of cycles to unlock length trends, variation tracking, and symptom patterns.</p>
      <div class="empty-actions">
        <button class="primary" onclick={onOpenCalendar}>Open calendar</button>
        <button onclick={loadSampleData}>Load sample data</button>
      </div>
    </section>
  {:else}
    {#if chartCycles.length > 0}
      <section class="card">
        <div class="card-head">
          <h3>Cycle lengths</h3>
          <span class="card-meta tabular">Avg {stats.avgCycleLength} days</span>
        </div>
        <div class="bars-wrap">
          <div
            class="avg-line"
            style:bottom="{Math.min(95, (stats.avgCycleLength / maxCycle) * 100)}%"
          ></div>
          {#each chartCycles as c (c.start)}
            {@const val = c.cycleLength ?? 0}
            {@const pct = Math.max(minBar, Math.round((val / maxCycle) * 100))}
            <div class="bar-col">
              <span class="bar-val tabular">{val}</span>
              <div class="bar-track">
                <div class="bar" style:height="{pct}%"></div>
              </div>
              <span class="bar-label">{formatShortDate(c.start)}</span>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    {#if stats.symptomCounts.length > 0}
      <section class="card">
        <div class="card-head">
          <h3>Most common symptoms</h3>
          <span class="card-meta">All logged days</span>
        </div>
        <div class="symptom-list">
          {#each stats.symptomCounts.slice(0, 6) as sym (sym.id)}
            <div class="sym-row">
              <span class="sym-name">{sym.label}</span>
              <div class="sym-track">
                <div class="sym-fill" style:width="{(sym.count / maxSymptomCount) * 100}%"></div>
              </div>
              <span class="sym-count tabular">{sym.count}</span>
            </div>
          {/each}
        </div>
      </section>
    {/if}

    <section class="card">
      <div class="card-head">
        <h3>Period history</h3>
        <span class="card-meta">{stats.periods.length} {stats.periods.length === 1 ? 'period' : 'periods'}</span>
      </div>
      <div class="history-list">
        {#each stats.periods as p (p.start)}
          <button class="hist-row" onclick={() => onOpenDay(p.start)}>
            <div class="hist-main">
              <strong>{formatShortDate(p.start)} – {formatShortDate(p.end)}</strong>
              <span class="hist-sub tabular">
                {p.length} {p.length === 1 ? 'day' : 'days'} period
              </span>
            </div>
            {#if p.cycleLength !== null}
              <span class="cycle-badge tabular">{p.cycleLength}d cycle</span>
            {:else}
              <span class="cycle-badge muted">First</span>
            {/if}
          </button>
        {/each}
      </div>
    </section>
  {/if}
</div>

<style>
  .insights {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .stat-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.65rem;
  }
  .stat {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    padding: 0.95rem 1rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 18px;
  }
  .label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .value {
    font-size: 1.5rem;
    font-weight: 750;
    letter-spacing: -0.02em;
  }
  .value small {
    font-size: 0.85rem;
    color: var(--muted);
    margin-left: 2px;
    font-weight: 600;
  }
  .meta {
    font-size: 0.76rem;
    color: var(--muted);
  }

  .card {
    padding: 1.1rem 1.15rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
  }
  .card.empty {
    text-align: center;
    padding: 2rem 1.25rem;
  }
  .card.empty h3 {
    margin: 0 0 0.4rem;
  }
  .card.empty p {
    margin: 0 auto 1.1rem;
    max-width: 340px;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .empty-actions {
    display: flex;
    justify-content: center;
    gap: 0.55rem;
    flex-wrap: wrap;
  }
  .card-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 0.9rem;
  }
  .card-head h3 {
    margin: 0;
    font-size: 0.96rem;
    font-weight: 650;
  }
  .card-meta {
    font-size: 0.78rem;
    color: var(--muted);
  }

  .bars-wrap {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
    height: 155px;
    padding-top: 1.35rem;
  }
  .avg-line {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1.5px dashed color-mix(in srgb, var(--accent) 55%, transparent);
    pointer-events: none;
  }
  .bar-col {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
  }
  .bar-val {
    font-size: 0.74rem;
    font-weight: 700;
    color: var(--fg);
  }
  .bar-track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .bar {
    width: min(32px, 78%);
    background: var(--accent);
    border-radius: 8px 8px 3px 3px;
    opacity: 0.88;
    transition: height 280ms ease;
  }
  .bar-label {
    font-size: 0.68rem;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .symptom-list {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .sym-row {
    display: grid;
    grid-template-columns: 112px 1fr 28px;
    align-items: center;
    gap: 0.65rem;
    font-size: 0.86rem;
  }
  .sym-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sym-track {
    height: 8px;
    border-radius: 999px;
    background: var(--surface-strong);
    overflow: hidden;
  }
  .sym-fill {
    height: 100%;
    border-radius: 999px;
    background: var(--accent);
  }
  .sym-count {
    text-align: right;
    font-weight: 650;
    color: var(--muted);
  }

  .history-list {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .hist-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    width: 100%;
    padding: 0.72rem 0.85rem;
    text-align: left;
    background: var(--bg);
    border-color: transparent;
    border-radius: 14px;
  }
  .hist-main {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }
  .hist-main strong {
    font-size: 0.9rem;
  }
  .hist-sub {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .cycle-badge {
    font-size: 0.76rem;
    font-weight: 700;
    padding: 0.25rem 0.6rem;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
    white-space: nowrap;
  }
  .cycle-badge.muted {
    background: var(--surface-strong);
    color: var(--muted);
  }

  @media (max-width: 440px) {
    .stat-grid {
      gap: 0.45rem;
    }
    .stat {
      padding: 0.8rem 0.65rem;
    }
    .value {
      font-size: 1.3rem;
    }
  }
</style>

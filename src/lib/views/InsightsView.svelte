<script lang="ts">
  import { formatShortDate } from '../cycle/dates'
  import { loadSampleData, useStats } from '../cycle/store.svelte'
  import Icon from '../ui/Icon.svelte'

  let { onOpenDay, onOpenCalendar }: { onOpenDay: (date: string) => void; onOpenCalendar: () => void } = $props()

  const stats = $derived(useStats())

  const chartCycles = $derived(
    stats.periods
      .filter((p) => p.cycleLength !== null && p.cycleLength >= 15 && p.cycleLength <= 60)
      .slice(0, 8)
      .reverse()
      .map((c) => ({
        start: c.start,
        val: c.cycleLength ?? 0,
      })),
  )

  const maxCycle = $derived(Math.max(stats.avgCycleLength + 4, ...chartCycles.map((c) => c.val), 32))
  const maxSymptomCount = $derived(Math.max(1, ...stats.symptomCounts.map((s) => s.count)))
</script>

<div class="insights">
  <h1 class="page-title">Insights</h1>

  <section class="group stats-strip">
    <div class="stat">
      <span class="label">Avg cycle</span>
      <strong class="value tabular">{stats.avgCycleLength}<small>d</small></strong>
      <span class="meta">{stats.isCalculated ? 'Calculated' : 'Default'}</span>
    </div>
    <div class="stat">
      <span class="label">Avg period</span>
      <strong class="value tabular">{stats.avgPeriodLength}<small>d</small></strong>
      <span class="meta">{stats.hasHistory ? `${stats.periods.length} logged` : 'Default'}</span>
    </div>
    <div class="stat">
      <span class="label">Range</span>
      <strong class="value tabular">{stats.cycleVariation !== null ? `±${stats.cycleVariation}` : '—'}<small>{stats.cycleVariation !== null ? 'd' : ''}</small></strong>
      <span class="meta">
        {stats.shortestCycle !== null && stats.longestCycle !== null
          ? `${stats.shortestCycle}–${stats.longestCycle}d`
          : '2+ cycles'}
      </span>
    </div>
  </section>

  {#if !stats.hasHistory}
    <section class="empty">
      <h3>No cycles logged yet</h3>
      <p>Log a couple of periods to see length trends, variation, and symptom patterns.</p>
      <div class="empty-actions">
        <button class="primary pill" onclick={onOpenCalendar}>Open calendar</button>
        <button class="tonal pill" onclick={loadSampleData}>Load sample data</button>
      </div>
    </section>
  {:else}
    {#if chartCycles.length > 0}
      <section class="block">
        <div class="block-head">
          <h2 class="section-label">Cycle lengths</h2>
          <span class="meta-right tabular">Avg {stats.avgCycleLength}d</span>
        </div>
        <div class="group chart-card">
          <div class="bars-wrap">
            <div
              class="avg-line"
              style:bottom="{Math.min(92, (stats.avgCycleLength / maxCycle) * 100)}%"
            ></div>
            {#each chartCycles as c (c.start)}
              <div class="bar-col">
                <span class="bar-val tabular">{c.val}</span>
                <div class="bar-track">
                  <div class="bar" style:height="{Math.max(12, Math.round((c.val / maxCycle) * 100))}%"></div>
                </div>
                <span class="bar-label">{formatShortDate(c.start)}</span>
              </div>
            {/each}
          </div>
        </div>
      </section>
    {/if}

    {#if stats.symptomCounts.length > 0}
      <section class="block">
        <h2 class="section-label">Top symptoms</h2>
        <div class="group sym-card">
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

    <section class="block">
      <h2 class="section-label">History</h2>
      <div class="group">
        {#each stats.periods as p (p.start)}
          <button class="row hist-row" onclick={() => onOpenDay(p.start)}>
            <div class="hist-main">
              <strong>{formatShortDate(p.start)} – {formatShortDate(p.end)}</strong>
              <span class="sub tabular">{p.length} {p.length === 1 ? 'day' : 'days'}</span>
            </div>
            <div class="hist-end">
              {#if p.cycleLength !== null}
                <span class="badge tabular">{p.cycleLength}d cycle</span>
              {:else}
                <span class="badge muted">First</span>
              {/if}
              <Icon name="chevronRight" size={16} />
            </div>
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
    gap: 1.45rem;
  }
  .stats-strip {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    padding: 1rem 0;
  }
  .stat {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 0.1rem;
    padding: 0 0.5rem;
  }
  .stat + .stat::before {
    content: '';
    position: absolute;
    left: 0;
    top: 12%;
    bottom: 12%;
    width: 1px;
    background: var(--divider);
  }
  .label {
    font-size: 0.7rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--muted);
  }
  .value {
    font-size: 1.65rem;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  .value small {
    font-size: 0.86rem;
    color: var(--muted);
    margin-left: 1px;
    font-weight: 600;
  }
  .meta {
    font-size: 0.74rem;
    color: var(--muted);
  }

  .empty {
    text-align: center;
    padding: 2.25rem 1rem;
  }
  .empty h3 {
    margin: 0 0 0.35rem;
    font-size: 1.05rem;
  }
  .empty p {
    margin: 0 auto 1.25rem;
    max-width: 310px;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .empty-actions {
    display: flex;
    justify-content: center;
    gap: 0.55rem;
    flex-wrap: wrap;
  }
  .pill {
    border-radius: 999px;
    padding: 0.6rem 1.25rem;
    font-size: 0.9rem;
  }

  .block {
    display: flex;
    flex-direction: column;
  }
  .block-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .meta-right {
    font-size: 0.76rem;
    color: var(--muted);
    margin-right: 0.25rem;
  }

  .chart-card {
    padding: 1.1rem 1rem 0.95rem;
  }
  .bars-wrap {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 0.45rem;
    height: 150px;
    padding-top: 1.35rem;
  }
  .avg-line {
    position: absolute;
    left: 0;
    right: 0;
    border-top: 1px dashed color-mix(in srgb, var(--accent) 48%, transparent);
    pointer-events: none;
  }
  .bar-col {
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.28rem;
  }
  .bar-val {
    font-size: 0.72rem;
    font-weight: 650;
  }
  .bar-track {
    flex: 1;
    width: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .bar {
    width: min(26px, 72%);
    background: var(--accent);
    border-radius: 6px 6px 3px 3px;
    opacity: 0.88;
  }
  .bar-label {
    font-size: 0.67rem;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }

  .sym-card {
    padding: 1rem 1.05rem;
    display: flex;
    flex-direction: column;
    gap: 0.68rem;
  }
  .sym-row {
    display: grid;
    grid-template-columns: 112px 1fr 24px;
    align-items: center;
    gap: 0.65rem;
    font-size: 0.86rem;
  }
  .sym-track {
    height: 6px;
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
    font-size: 0.82rem;
  }

  .hist-row {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.88rem 1rem;
    border-radius: 0;
    text-align: left;
  }
  .hist-row:hover {
    background: var(--surface-strong);
  }
  .hist-main strong {
    display: block;
    font-size: 0.92rem;
    font-weight: 600;
  }
  .sub {
    font-size: 0.78rem;
    color: var(--muted);
  }
  .hist-end {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    color: var(--muted);
  }
  .badge {
    font-size: 0.76rem;
    font-weight: 650;
    padding: 0.22rem 0.56rem;
    border-radius: 999px;
    background: var(--accent-soft);
    color: var(--accent);
    white-space: nowrap;
  }
  .badge.muted {
    background: var(--surface-strong);
    color: var(--muted);
  }
</style>

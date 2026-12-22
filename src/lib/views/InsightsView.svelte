<script lang="ts">
  import { diffDays, formatFullDate, formatShortDate } from '../cycle/dates'
  import { MOCK } from '../cycle/mock'
  import { cycleData, loadScenario, useStats } from '../cycle/store.svelte'
  import type { SymptomId } from '../cycle/types'

  let { onOpenDay, onOpenCalendar }: { onOpenDay: (date: string) => void; onOpenCalendar: () => void } = $props()

  const stats = $derived(useStats())

  /** Newest first. The cycle in progress has no length of its own yet, only the days so far. */
  const cycles = $derived(
    stats.periods.slice(0, 8).map((p, i) => {
      const next = stats.periods[i - 1]
      return {
        start: p.start,
        period: p.length,
        days: next ? diffDays(p.start, next.start) : (stats.currentCycleDay ?? p.length),
        ongoing: !next,
      }
    }),
  )
  const longest = $derived(Math.max(stats.avgCycleLength, ...cycles.map((c) => c.days)))

  const title = $derived.by(() => {
    if (!stats.isCalculated) return 'Your first cycle is under way'
    const spread = Math.ceil((stats.cycleVariation ?? 0) / 2)
    return spread ? `Your cycle is usually ${stats.avgCycleLength} days, give or take ${spread}` : `Your cycle is ${stats.avgCycleLength} days, every time`
  })

  // How often each symptom fell on each day of the cycle.
  const DAYS = $derived(Array.from({ length: stats.avgCycleLength }, (_, i) => i + 1))
  const rows = $derived.by(() => {
    const starts = stats.periods.map((p) => p.start)
    const counts = new Map<SymptomId, number[]>()
    for (const log of Object.values(cycleData.logs)) {
      const from = starts.find((s) => s <= log.date)
      if (!from) continue
      const day = diffDays(from, log.date) + 1
      if (day > stats.avgCycleLength) continue
      for (const s of log.symptoms) {
        const row = counts.get(s) ?? Array(stats.avgCycleLength).fill(0)
        row[day - 1] += 1
        counts.set(s, row)
      }
    }
    return stats.symptomCounts
      .filter((s) => counts.has(s.id))
      .slice(0, 7)
      .map((s) => ({ ...s, perDay: counts.get(s.id)! }))
  })
  const peak = $derived(Math.max(1, ...rows.flatMap((r) => r.perDay)))

  let picked = $state<{ id: SymptomId; day: number } | null>(null)
  const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
  const readout = $derived.by(() => {
    const row = rows.find((r) => r.id === picked?.id) ?? rows[0]
    if (!row) return ''
    const day = picked ? picked.day : row.perDay.indexOf(Math.max(...row.perDay)) + 1
    const n = row.perDay[day - 1]
    if (!picked) return `${row.label} show up most on day ${day}`
    return n ? `${row.label} on day ${day}: logged ${times(n)}` : `${row.label} on day ${day}: never logged`
  })

  function point(e: PointerEvent, id: SymptomId) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const day = Math.floor(((e.clientX - box.left) / box.width) * DAYS.length) + 1
    picked = { id, day: Math.min(DAYS.length, Math.max(1, day)) }
  }
  function keydown(e: KeyboardEvent, id: SymptomId) {
    const move = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!move) return
    e.preventDefault()
    const from = picked?.id === id ? picked.day : 0
    picked = { id, day: Math.min(DAYS.length, Math.max(1, from + move)) }
  }
</script>

{#if !stats.hasHistory}
  <div class="empty">
    <h1 class="page-title">Nothing to compare yet</h1>
    <p>Log two periods and your cycle lengths and symptom patterns show up here.</p>
    <button class="primary" onclick={onOpenCalendar}>Pick past dates</button>
    {#if MOCK}<button class="text" onclick={() => loadScenario('luteal')}>Fill with mock data</button>{/if}
  </div>
{:else}
  <div class="insights">
    <header>
      <h1 class="page-title">{title}</h1>
      <dl>
        <div>
          <dt>Average period</dt>
          <dd>{stats.avgPeriodLength} days</dd>
        </div>
        <div>
          <dt>Shortest cycle</dt>
          <dd>{stats.shortestCycle ? `${stats.shortestCycle} days` : 'Not yet'}</dd>
        </div>
        <div>
          <dt>Longest cycle</dt>
          <dd>{stats.longestCycle ? `${stats.longestCycle} days` : 'Not yet'}</dd>
        </div>
      </dl>
    </header>

    <section>
      <h2 class="section-label">Your cycles</h2>
      <div class="cycles">
        {#each cycles as c (c.start)}
          <button
            class={['cycle', c.ongoing && 'ongoing']}
            onclick={() => onOpenDay(c.start)}
            aria-label="Started {formatFullDate(c.start)}: {c.period} days of period, {c.days} days {c.ongoing ? 'so far' : 'in total'}"
          >
            <span class="date">{formatShortDate(c.start)}</span>
            <span class="track">
              <span class="bleed tabular" style:width="{(c.period / longest) * 100}%">{c.period}</span>
              <span class="rest" style:width="{((c.days - c.period) / longest) * 100}%"></span>
            </span>
            <span class="total tabular">{c.days}</span>
          </button>
        {/each}
      </div>
      <p class="key">
        <span><i class="bleed"></i>Period days</span>
        <span><i class="rest"></i>Rest of the cycle</span>
        <span><i class="now"></i>So far</span>
      </p>
    </section>

    {#if rows.length}
      <section class="when">
        <h2 class="section-label">When symptoms show up</h2>
        <p class="readout" aria-live="polite">{readout}</p>
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="matrix" onpointerleave={() => (picked = null)}>
          {#each rows as r (r.id)}
            <span class="name">{r.label}</span>
            <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
            <div
              class="cells"
              role="img"
              tabindex="0"
              aria-label="{r.label}: {r.perDay.map((n, i) => (n ? `day ${i + 1} ${times(n)}` : '')).filter(Boolean).join(', ')}"
              style:grid-template-columns="repeat({DAYS.length}, minmax(0, 1fr))"
              onpointermove={(e) => point(e, r.id)}
              onpointerdown={(e) => point(e, r.id)}
              onkeydown={(e) => keydown(e, r.id)}
              onblur={() => (picked = null)}
            >
              {#each r.perDay as n, i (i)}
                <i
                  class={[n && 'hit', picked?.id === r.id && picked.day === i + 1 && 'on']}
                  style:--n="{n ? 45 + (55 * n) / peak : 0}%"
                ></i>
              {/each}
            </div>
          {/each}
          <span></span>
          <div class="axis" aria-hidden="true">
            <span>Day 1</span>
            <span style:left="{(13.5 / DAYS.length) * 100}%">14</span>
            <span class="last">{DAYS.length}</span>
          </div>
        </div>
      </section>
    {/if}
  </div>
{/if}

<style>
  .insights {
    display: grid;
    gap: 2.25rem;
  }
  .page-title {
    padding-top: 0.4rem;
    text-wrap: balance;
  }
  dl {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin: 1.1rem 0 0;
  }
  dt {
    font-size: 0.87rem;
    color: var(--muted);
  }
  dd {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 700;
  }

  .cycle {
    display: grid;
    grid-template-columns: 3.4rem minmax(0, 1fr) 1.6rem;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    padding: 5px 0;
    border-radius: 8px;
    text-align: left;
  }
  .cycle:hover {
    background: var(--surface);
  }
  .date {
    font-size: 0.9rem;
    color: var(--muted);
  }
  .total {
    font-weight: 700;
    text-align: right;
  }
  .track {
    display: flex;
    gap: 2px;
    height: 26px;
  }
  .track .bleed {
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: var(--accent);
    color: #fff;
    font-size: 0.87rem;
    font-weight: 700;
  }
  .track .rest {
    border-radius: 999px;
    background: var(--surface-strong);
  }
  .ongoing .date {
    color: var(--fg);
    font-weight: 700;
  }
  .ongoing .rest {
    background: var(--mark);
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1.1rem;
    margin: 0.8rem 0 0;
    font-size: 0.87rem;
    color: var(--muted);
  }
  .key span {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }
  .key i {
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: var(--surface-strong);
  }
  .key .bleed {
    background: var(--accent);
  }
  .key .now {
    background: var(--mark);
  }

  .when .section-label {
    margin-bottom: 0.15rem;
  }
  .readout {
    margin: 0 0 0.9rem;
    color: var(--muted);
  }
  .matrix {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: 0.7rem;
    align-items: center;
  }
  .name {
    font-size: 0.9rem;
  }
  .cells {
    display: grid;
    gap: 2px;
    padding: 2px 0;
    touch-action: pan-y;
  }
  .cells i {
    display: grid;
    place-items: center;
    height: 28px;
    border-radius: 999px;
  }
  .cells i::before {
    content: '';
    width: 4px;
    height: 4px;
    border-radius: 999px;
    background: var(--surface-strong);
  }
  /* More often means a taller, deeper petal */
  .cells i.hit::before {
    width: 100%;
    height: var(--n);
    background: color-mix(in srgb, var(--accent-ink) var(--n), var(--blush));
  }
  .cells i.on {
    box-shadow: 0 0 0 2px var(--fg);
  }
  .axis {
    position: relative;
    height: 1.4rem;
    font-size: 0.84rem;
    color: var(--muted);
  }
  .axis span {
    position: absolute;
  }
  .axis span:nth-child(2) {
    translate: -50%;
  }
  .axis .last {
    right: 0;
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: center;
    gap: 0.75rem;
    min-height: 70%;
  }
  .empty p {
    margin: 0 0 0.5rem;
    max-width: 24rem;
    color: var(--muted);
  }
  .empty .primary {
    height: 50px;
    padding: 0 1.6rem;
    border-radius: 999px;
  }
  .empty .text {
    padding: 0.5rem 0;
    color: var(--accent-ink);
    font-weight: 600;
  }

  @media (min-width: 820px) {
    .insights {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: 3rem;
    }
    header {
      grid-column: 1 / -1;
      display: flex;
      align-items: end;
      justify-content: space-between;
      gap: 2rem;
    }
    dl {
      gap: 2rem;
      margin: 0;
    }
  }
</style>

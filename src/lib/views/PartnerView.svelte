<script lang="ts">
  import { addDays, diffDays, formatRelativeDays, formatShortDate, todayIso } from '../cycle/dates'
  import { dialDays, upcomingDates } from '../cycle/dial'
  import type { CyclePhase } from '../cycle/types'
  import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../cycle/types'
  import type { PartnerShare } from '../share/share'
  import CycleDial from '../ui/CycleDial.svelte'
  import MoodFace from '../ui/MoodFace.svelte'
  import Upcoming from '../ui/Upcoming.svelte'

  /** What a partner sees: worked out from the shared dates, so it stays right between updates. */
  let { data }: { data: PartnerShare } = $props()

  const TIPS: Record<CyclePhase, string> = {
    menstrual: 'Cramps and tiredness are common now. Warmth, food and patience go a long way.',
    follicular: 'Energy often picks up around now. A good time to make plans together.',
    ovulation: 'These are the most fertile days, by estimate.',
    luteal: 'Things may feel heavier before a period. A little extra care helps.',
    unknown: 'Nothing special to know today. Asking how the day went is always good.',
  }

  const today = todayIso()
  const who = $derived(data.name || 'Your partner')
  const day = $derived(Math.max(1, diffDays(data.cycleStart, today) + 1))
  const luteal = $derived(data.lutealLength ?? null)
  const nextPeriod = $derived(addDays(data.cycleStart, data.cycleLength))
  const left = $derived(diffDays(today, nextPeriod))
  const onPeriod = $derived(day <= data.periodLength)
  const days = $derived(dialDays({ cycle: data.cycleLength, period: data.periodLength, current: day, luteal, known: true }))

  let selected = $state<number | null>(null)
  const plural = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

  const view = $derived.by(() => {
    if (selected !== null) {
      const date = addDays(data.cycleStart, selected - 1)
      return { title: days[selected - 1].label, text: `${formatShortDate(date)}, ${formatRelativeDays(date).toLowerCase()}` }
    }
    if (onPeriod) return { title: `${who}: day ${day} of the period`, text: TIPS.menstrual }
    if (left < 0) return { title: `${who}: period ${plural(-left)} late`, text: 'A few days either way is common.' }
    return {
      title: left === 0 ? `${who}: period may start today` : `${who}: period in about ${plural(left)}`,
      text: TIPS[days[day - 1].phase],
    }
  })

  // Yesterday's mood is not today's.
  const now = $derived(data.today?.date === today ? data.today : null)
  const upcoming = $derived(
    upcomingDates({ today, nextPeriod, period: data.avgPeriodLength, cycle: data.cycleLength, luteal }),
  )
</script>

<div class="partner">
  <div class="dial"><CycleDial {days} today={day} bind:selected value={String(selected ?? day)} unit="day of cycle" /></div>
  <div class="says" aria-live="polite">
    <h1>{view.title}</h1>
    <p>{view.text}</p>
  </div>

  {#if now?.moods?.length || now?.symptoms?.length}
    <section>
      <h2 class="section-label">Feeling today</h2>
      <div class="feeling">
        {#each now.moods ?? [] as id (id)}
          <span class="mood"><MoodFace mood={id} size={46} />{MOOD_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
        {/each}
        {#if now.symptoms?.length}
          <span class="tags">
            {#each now.symptoms as id (id)}
              <span class="tag symptom">{SYMPTOM_OPTIONS.find((o) => o.id === id)?.label ?? id}</span>
            {/each}
          </span>
        {/if}
      </div>
    </section>
  {/if}

  <section>
    <h2 class="section-label">Coming up</h2>
    <Upcoming items={upcoming} {today} />
  </section>
</div>

<style>
  .partner {
    display: grid;
    gap: 1.75rem;
  }
  .dial {
    width: min(100%, 340px);
    margin: 0 auto -1rem;
  }
  .says {
    text-align: center;
  }
  h1 {
    margin: 0;
    font-family: var(--display);
    font-size: 1.6rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    line-height: 1.15;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  p {
    max-width: 22rem;
    margin: 0.4rem auto 0;
    color: var(--muted);
    text-wrap: balance;
  }
  .feeling {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.9rem 1.1rem;
  }
  .mood {
    display: grid;
    justify-items: center;
    gap: 0.3rem;
    font-size: 0.87rem;
    font-weight: 600;
    --face: var(--blush);
    --face-line: var(--accent-ink);
  }
</style>

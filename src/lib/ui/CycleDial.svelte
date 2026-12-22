<script lang="ts">
  /** The cycle as a flower with one petal per day. */
  import type { CyclePhase } from '../cycle/types'

  export interface DialDay {
    day: number
    phase: CyclePhase
    kind: 'period' | 'late' | 'ovulation' | 'fertile' | 'plain'
    label: string
  }

  let {
    days,
    today,
    selected = $bindable(null),
    value,
    unit,
  }: {
    days: DialDay[]
    today: number | null
    selected?: number | null
    value: string
    unit: string
  } = $props()

  const step = $derived(360 / days.length)
  const shown = $derived(selected ?? today)

  function at(deg: number, r: number) {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
  }

  const REACH = { period: 146, late: 146, ovulation: 146, fertile: 138, plain: 129 }
  const reach = (d: DialDay) => (d.day === shown ? 160 : REACH[d.kind])

  function petal(d: DialDay) {
    const mid = (d.day - 0.5) * step
    const w = step / 2
    const tip = reach(d)
    return `M${at(mid, 74)} C${at(mid - w * 1.1, 98)} ${at(mid - w * 1.9, tip)} ${at(mid, tip)} C${at(mid + w * 1.9, tip)} ${at(mid + w * 1.1, 98)} ${at(mid, 74)}Z`
  }

  function dayAt(e: PointerEvent): number | null {
    const box = (e.currentTarget as SVGElement).getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width - 0.5) * 360
    const y = ((e.clientY - box.top) / box.height - 0.5) * 360
    if (Math.hypot(x, y) < 76) return null
    const deg = ((Math.atan2(y, x) * 180) / Math.PI + 450) % 360
    return Math.min(days.length, Math.floor(deg / step) + 1)
  }

  function pick(day: number | null) {
    selected = day === today ? null : day
  }

  function keydown(e: KeyboardEvent) {
    const from = shown ?? 1
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') pick((from % days.length) + 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') pick(((from - 2 + days.length) % days.length) + 1)
    else if (e.key === 'Home' || e.key === 'Escape') pick(null)
    else return
    e.preventDefault()
  }
</script>

<svg
  class="dial"
  viewBox="-180 -180 360 360"
  role="slider"
  tabindex="0"
  aria-label="Day of cycle"
  aria-valuemin={1}
  aria-valuemax={days.length}
  aria-valuenow={shown ?? 1}
  aria-valuetext={shown ? `Day ${shown}, ${days[shown - 1]?.label}` : 'Nothing logged yet'}
  onpointerdown={(e) => pick(dayAt(e))}
  onpointermove={(e) => {
    if (e.buttons && dayAt(e) !== null) pick(dayAt(e))
  }}
  onkeydown={keydown}
>
  <g class="flower">
    {#each days as d (d.day)}
      <path
        class={['petal', d.kind, today !== null && d.day <= today && 'past', d.day === shown && 'shown']}
        d={petal(d)}
      />
    {/each}
  </g>
  {#if shown !== null}
    <circle class="pin" r="4.5" transform="rotate({(shown - 0.5) * step}) translate(0 -171)" />
  {/if}
  <circle class="heart" r="84" />

  <text class={['value', value.length > 2 && 'long']} y="16">{value}</text>
  <text class="unit" y="42">{unit}</text>
</svg>

<style>
  .dial {
    display: block;
    width: 100%;
    overflow: visible;
    cursor: pointer;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
    border-radius: 50%;
  }
  .flower {
    animation: bloom 700ms cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
  }
  @keyframes bloom {
    from {
      transform: rotate(-20deg) scale(0.6);
      opacity: 0;
    }
  }
  .petal {
    fill: var(--mark-dim);
    stroke: var(--bg);
    stroke-width: 2;
    transition: d 260ms cubic-bezier(0.2, 0.9, 0.25, 1), fill 160ms ease;
  }
  .petal.past {
    fill: var(--mark);
  }
  .petal.fertile {
    fill: var(--blush);
  }
  .petal.ovulation {
    fill: var(--blush-strong);
  }
  .petal.shown {
    fill: var(--muted);
  }
  .petal.period {
    fill: var(--accent);
  }
  .petal.late {
    fill: var(--flow-light);
  }
  .pin {
    fill: var(--accent-ink);
  }
  .heart {
    fill: var(--surface);
  }
  text {
    fill: var(--fg);
    text-anchor: middle;
    pointer-events: none;
  }
  .value {
    font-family: var(--display);
    font-size: 72px;
    font-weight: 500;
    letter-spacing: -2px;
  }
  .value.long {
    font-size: 54px;
  }
  .unit {
    fill: var(--muted);
    font-size: 14px;
    font-weight: 550;
  }
</style>

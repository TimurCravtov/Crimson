<script lang="ts">
  /** The Crimson emblem drawn as a cycle: one thorn per day around a drop, with an orb that fills up as the days pass. */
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
    level,
  }: {
    days: DialDay[]
    today: number | null
    selected?: number | null
    value: string
    unit: string
    level: number
  } = $props()

  const BASE = 116
  const step = $derived(360 / days.length)
  const shown = $derived(selected ?? today)

  function at(deg: number, r: number) {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
  }

  function thorn(d: DialDay) {
    const mid = (d.day - 0.5) * step
    const w = step / 2 + 0.25
    let len = { period: 40, late: 40, ovulation: 40, fertile: 30, plain: 22 }[d.kind]
    if (d.day === shown) len = 58
    // Each thorn leans clockwise, the way the cycle runs.
    const lean = step * 0.42
    return `M${at(mid - w, BASE - 3)} L${at(mid - w, BASE)} Q${at(mid - w * 0.15, BASE + len * 0.5)} ${at(mid + lean, BASE + len)} Q${at(mid + w * 0.55, BASE + len * 0.35)} ${at(mid + w, BASE)} L${at(mid + w, BASE - 3)}Z`
  }

  function dayAt(e: PointerEvent): number | null {
    const box = (e.currentTarget as SVGElement).getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width - 0.5) * 360
    const y = ((e.clientY - box.top) / box.height - 0.5) * 360
    if (Math.hypot(x, y) < 88) return null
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
  <defs>
    <clipPath id="orb-clip"><circle cy="16" r="72" /></clipPath>
  </defs>

  <g class="thorns">
    {#each days as d (d.day)}
      <path
        class={['thorn', d.kind, today !== null && d.day <= today && 'past', d.day === shown && 'shown']}
        d={thorn(d)}
      />
    {/each}
  </g>

  <circle class="body" r={BASE} />
  <path class="drop" d="M0 -111 C10 -76 87 -62 87 12 A87 87 0 0 1 -87 12 C-87 -62 -10 -76 0 -111Z" />

  <g clip-path="url(#orb-clip)">
    <circle class="orb" cy="16" r="72" />
    <g class="liquid" style:transform="translateY({88 - 152 * Math.min(1, level)}px)">
      <path
        class="wave"
        d="M-216 0 Q-198 -7 -180 0 T-144 0 T-108 0 T-72 0 T-36 0 T0 0 T36 0 T72 0 T108 0 T144 0 V170 H-216Z"
      />
    </g>
  </g>

  <text class={['value', value.length > 2 && 'long']} y="34">{value}</text>
  <text class="unit" y="61">{unit}</text>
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
  .thorns {
    animation: unfurl 520ms cubic-bezier(0.2, 0.9, 0.25, 1) backwards;
  }
  @keyframes unfurl {
    from {
      transform: rotate(-28deg) scale(0.72);
    }
  }
  .thorn {
    fill: var(--mark-dim);
    transition: d 220ms cubic-bezier(0.2, 0.9, 0.25, 1), fill 160ms ease;
  }
  .thorn.past {
    fill: var(--mark);
  }
  .thorn.period,
  .thorn.late {
    fill: var(--accent);
  }
  .thorn.late {
    fill: var(--accent-ink);
  }
  .thorn.ovulation {
    fill: var(--bg);
    stroke: var(--fg);
    stroke-width: 2;
  }
  .thorn.shown {
    fill: var(--fg);
  }
  .thorn.shown.period,
  .thorn.shown.late {
    fill: var(--accent-ink);
  }
  .body {
    fill: var(--surface-strong);
  }
  .drop {
    fill: var(--bg);
  }
  .orb {
    fill: var(--accent-deep);
  }
  .liquid {
    transition: transform 700ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .wave {
    fill: var(--accent);
    animation: drift 5s linear infinite;
  }
  @keyframes drift {
    to {
      transform: translateX(72px);
    }
  }
  text {
    fill: #fff;
    text-anchor: middle;
    pointer-events: none;
  }
  .value {
    font-family: var(--display);
    font-size: 92px;
    font-weight: 600;
  }
  .value.long {
    font-size: 62px;
  }
  .unit {
    font-size: 14px;
    font-weight: 600;
  }
</style>

<script lang="ts">
  import type { MoodId } from '../cycle/types'

  let { mood, size = 28 }: { mood: MoodId; size?: number } = $props()

  /** Eyes and mouth on a 32px face. */
  const FACES: Record<MoodId, string> = {
    calm: 'M9 14q2 2 4 0M19 14q2 2 4 0M12 20.5q4 2.5 8 0',
    happy: 'M9 14.5q2-3 4 0M19 14.5q2-3 4 0M10.5 19q5.5 6.5 11 0',
    focused: 'M11.5 13v1.5M20.5 13v1.5M12.5 21h7',
    sensitive: 'M11.5 13v1.5M20.5 13v1.5M13 21.5q3-2.5 6 0M23.5 17.5q2 2.8 0 3.6q-2-.8 0-3.6',
    irritable: 'M9 11.5l4 2M23 11.5l-4 2M11.5 15.5v.5M20.5 15.5v.5M12 22q4-2.5 8 0',
    anxious: 'M11.5 13v1.5M20.5 13v1.5M10.5 21q1.8-2.5 3.6 0t3.6 0t3.6 0',
    low: 'M9 14.5h4M19 14.5h4M13 21.5h6',
    sad: 'M9.5 12.5l3-1M22.5 12.5l-3-1M11.5 15v1M20.5 15v1M11.5 23q4.5-4.5 9 0',
  }
</script>

<svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="15" />
  <path d={FACES[mood]} />
</svg>

<style>
  svg {
    flex-shrink: 0;
  }
  circle {
    fill: var(--face, var(--surface-strong));
    transition: fill 160ms ease;
  }
  path {
    fill: none;
    stroke: var(--face-line, var(--fg));
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>

<script lang="ts">
  import { FLOW_OPTIONS, type FlowLevel } from '../cycle/types'

  let { value, onPick }: { value: FlowLevel; onPick: (flow: FlowLevel) => void } = $props()

  const FILL: Record<FlowLevel, number> = { none: 0, spotting: 0.16, light: 0.36, medium: 0.64, heavy: 1 }
  const DROP = 'M14 2C15 9 25 15 25 24A11 11 0 0 1 3 24C3 15 13 9 14 2Z'
  const uid = $props.id()
</script>

<div class="flow" role="radiogroup" aria-label="Flow">
  {#each FLOW_OPTIONS as opt (opt.id)}
    <button role="radio" aria-checked={value === opt.id} onclick={() => onPick(opt.id)}>
      <svg viewBox="0 0 28 37" width="30" height="40" aria-hidden="true">
        <clipPath id="{uid}-{opt.id}"><path d={DROP} /></clipPath>
        <path class="shell" d={DROP} />
        <rect
          class="fill"
          clip-path="url(#{uid}-{opt.id})"
          x="0"
          y={35 - 33 * FILL[opt.id]}
          width="28"
          height="36"
        />
        {#if opt.id === 'none'}<path class="slash" d="M9 28 19 19" />{/if}
      </svg>
      <span>{opt.label}</span>
    </button>
  {/each}
</div>

<style>
  .flow {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.25rem;
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.45rem;
    padding: 0.7rem 0 0.6rem;
    border-radius: 22px;
    font-size: 0.84rem;
    font-weight: 550;
    color: var(--muted);
  }
  button:hover:not([aria-checked='true']) {
    background: var(--surface-strong);
  }
  .shell {
    fill: var(--surface-strong);
  }
  button[aria-checked='true'] .shell {
    fill: var(--surface);
  }
  .fill {
    fill: var(--flow-medium);
  }
  .slash {
    stroke: var(--muted);
    stroke-width: 2;
    stroke-linecap: round;
  }
  button[aria-checked='true'] {
    background: var(--blush);
    color: var(--accent-ink);
    font-weight: 700;
  }
</style>

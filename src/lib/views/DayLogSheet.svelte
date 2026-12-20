<script lang="ts">
  import { formatFullDate, formatRelativeDays } from '../cycle/dates'
  import {
    clearDay,
    cycleData,
    logPeriodSpan,
    setFlow,
    setNote,
    toggleMood,
    toggleSymptom,
  } from '../cycle/store.svelte'
  import { FLOW_OPTIONS, MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../cycle/types'
  import Icon from '../ui/Icon.svelte'
  import Sheet from '../ui/Sheet.svelte'

  let { date, onClose }: { date: string; onClose: () => void } = $props()

  const log = $derived(cycleData.logs[date] ?? { date, flow: 'none', symptoms: [], moods: [], note: '' })
  const hasAnyData = $derived(
    log.flow !== 'none' || log.symptoms.length > 0 || log.moods.length > 0 || log.note.trim().length > 0,
  )
  const rel = $derived(formatRelativeDays(date))
  const title = $derived(`${rel} · ${formatFullDate(date)}`)
</script>

<Sheet {title} {onClose}>
  <div class="sections">
    <section>
      <div class="section-head">
        <h4>Flow</h4>
        <button
          class="mini-action"
          onclick={() => logPeriodSpan(date, cycleData.settings.defaultPeriodLength)}
        >
          <Icon name="plus" size={14} />
          Log {cycleData.settings.defaultPeriodLength}-day period from here
        </button>
      </div>
      <div class="flow-grid">
        {#each FLOW_OPTIONS as opt (opt.id)}
          <button
            class="flow-btn"
            class:active={log.flow === opt.id}
            class:spotting={opt.id === 'spotting'}
            onclick={() => setFlow(date, opt.id)}
          >
            <span class="drops" aria-hidden="true">
              {#if opt.drops === 0}
                <span class="none-dot"></span>
              {:else}
                {#each Array(opt.drops) as _, i (i)}
                  <Icon name="drop" size={14} />
                {/each}
              {/if}
            </span>
            <span>{opt.label}</span>
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h4>Symptoms</h4>
      <div class="chips">
        {#each SYMPTOM_OPTIONS as opt (opt.id)}
          {@const selected = log.symptoms.includes(opt.id)}
          <button
            class="chip"
            class:selected
            aria-pressed={selected}
            onclick={() => toggleSymptom(date, opt.id)}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h4>Mood</h4>
      <div class="chips">
        {#each MOOD_OPTIONS as opt (opt.id)}
          {@const selected = log.moods.includes(opt.id)}
          <button
            class="chip mood"
            class:selected
            aria-pressed={selected}
            onclick={() => toggleMood(date, opt.id)}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h4>Notes</h4>
      <textarea
        rows="3"
        placeholder="Sleep, energy, medication, anything you want to remember…"
        value={log.note}
        oninput={(e) => setNote(date, (e.currentTarget as HTMLTextAreaElement).value)}
      ></textarea>
    </section>

    <div class="footer">
      {#if hasAnyData}
        <button class="danger clear-btn" onclick={() => clearDay(date)}>
          <Icon name="trash" size={15} />
          Clear day
        </button>
      {:else}
        <span></span>
      {/if}
      <button class="primary done-btn" onclick={onClose}>Done</button>
    </div>
  </div>
</Sheet>

<style>
  .sections {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-bottom: 0.55rem;
  }
  h4 {
    margin: 0 0 0.55rem;
    font-size: 0.8rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
  }
  .section-head h4 {
    margin: 0;
  }
  .mini-action {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.28rem 0.65rem;
    font-size: 0.78rem;
    border-radius: 999px;
    border-color: color-mix(in srgb, var(--accent) 32%, transparent);
    color: var(--accent);
    background: var(--accent-soft);
  }
  .flow-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.4rem;
  }
  .flow-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.6rem 0.2rem;
    font-size: 0.76rem;
    font-weight: 550;
    border-radius: 12px;
    background: var(--surface);
    border-color: transparent;
  }
  .flow-btn .drops {
    display: inline-flex;
    align-items: center;
    height: 16px;
    color: var(--accent);
  }
  .flow-btn.spotting .drops {
    opacity: 0.65;
  }
  .none-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    border: 1.8px solid var(--muted);
  }
  .flow-btn.active {
    background: var(--accent);
    color: var(--accent-fg);
    border-color: transparent;
  }
  .flow-btn.active .drops {
    color: var(--accent-fg);
    opacity: 1;
  }
  .flow-btn.active .none-dot {
    border-color: var(--accent-fg);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.42rem;
  }
  .chip {
    padding: 0.38rem 0.78rem;
    font-size: 0.84rem;
    border-radius: 999px;
    background: var(--surface);
    border-color: transparent;
  }
  .chip.selected {
    background: var(--accent-soft);
    color: var(--accent);
    border-color: color-mix(in srgb, var(--accent) 42%, transparent);
    font-weight: 600;
  }
  .chip.mood.selected {
    background: var(--fertile-soft);
    color: var(--fertile);
    border-color: color-mix(in srgb, var(--fertile) 42%, transparent);
  }
  textarea {
    width: 100%;
    resize: vertical;
    min-height: 76px;
    padding: 0.75rem 0.85rem;
    font: inherit;
    font-size: 0.92rem;
    color: var(--fg);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    outline: none;
  }
  textarea:focus {
    border-color: var(--accent);
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.25rem;
  }
  .clear-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.55rem 0.9rem;
    font-size: 0.88rem;
  }
  .done-btn {
    min-width: 100px;
    padding: 0.6rem 1.4rem;
  }
  @media (max-width: 420px) {
    .flow-grid {
      gap: 0.3rem;
    }
    .flow-btn {
      font-size: 0.71rem;
      padding: 0.55rem 0.1rem;
    }
  }
</style>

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
          Log {cycleData.settings.defaultPeriodLength} days from here
        </button>
      </div>
      <div class="flow-grid">
        {#each FLOW_OPTIONS as opt (opt.id)}
          <button
            class={['flow-btn', log.flow === opt.id && 'active', opt.id === 'spotting' && 'spotting']}
            onclick={() => setFlow(date, opt.id)}
          >
            <span class="drops" aria-hidden="true">
              {#if opt.drops === 0}
                <span class="none-dot"></span>
              {:else}
                {#each Array(opt.drops) as _, i (i)}
                  <Icon name="drop" size={13} />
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
          <button
            class={['chip', log.symptoms.includes(opt.id) && 'selected']}
            aria-pressed={log.symptoms.includes(opt.id)}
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
          <button
            class={['chip mood', log.moods.includes(opt.id) && 'selected']}
            aria-pressed={log.moods.includes(opt.id)}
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
        placeholder="Sleep, energy, anything worth remembering…"
        value={log.note}
        oninput={(e) => setNote(date, (e.currentTarget as HTMLTextAreaElement).value)}
      ></textarea>
    </section>

    <div class="footer">
      {#if hasAnyData}
        <button class="danger clear-btn" onclick={() => clearDay(date)}>Clear day</button>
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
    gap: 1.35rem;
  }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-bottom: 0.55rem;
  }
  h4 {
    margin: 0 0 0.55rem;
    font-size: 0.72rem;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .section-head h4 {
    margin: 0;
  }
  .mini-action {
    padding: 0.25rem 0.65rem;
    font-size: 0.78rem;
    font-weight: 600;
    border-radius: 999px;
    color: var(--accent);
    background: var(--accent-soft);
  }
  .flow-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.3rem;
    padding: 0.25rem;
    background: var(--surface);
    border-radius: 16px;
  }
  .flow-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.58rem 0.15rem;
    font-size: 0.74rem;
    font-weight: 550;
    border-radius: 12px;
    color: var(--muted);
  }
  .flow-btn .drops {
    display: inline-flex;
    align-items: center;
    height: 15px;
    color: var(--accent);
  }
  .flow-btn.spotting .drops {
    opacity: 0.6;
  }
  .none-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    border: 1.7px solid var(--muted);
  }
  .flow-btn.active {
    background: var(--bg);
    color: var(--accent);
    font-weight: 650;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.08);
  }
  .flow-btn.active .none-dot {
    border-color: var(--accent);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    padding: 0.42rem 0.85rem;
    font-size: 0.84rem;
    font-weight: 500;
    border-radius: 999px;
    background: var(--surface);
    color: var(--fg);
  }
  .chip.selected {
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 650;
  }
  .chip.mood.selected {
    background: var(--fertile-soft);
    color: var(--fertile);
  }
  textarea {
    width: 100%;
    resize: vertical;
    min-height: 78px;
    padding: 0.8rem 0.9rem;
    font: inherit;
    font-size: 0.92rem;
    color: var(--fg);
    background: var(--surface);
    border: none;
    border-radius: 16px;
    outline: none;
  }
  textarea:focus {
    box-shadow: inset 0 0 0 1.5px var(--accent);
  }
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.15rem;
  }
  .clear-btn {
    padding: 0.55rem 0.85rem;
    font-size: 0.88rem;
    font-weight: 550;
    border-radius: 999px;
  }
  .done-btn {
    min-width: 104px;
    padding: 0.62rem 1.45rem;
    border-radius: 999px;
  }
</style>

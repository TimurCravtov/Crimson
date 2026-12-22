<script lang="ts">
  import { formatRelativeDays, fromIso } from '../cycle/dates'
  import {
    clearDay,
    cycleData,
    logPeriodSpan,
    setFlow,
    setNote,
    toggleMood,
    toggleSymptom,
  } from '../cycle/store.svelte'
  import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from '../cycle/types'
  import FlowPicker from '../ui/FlowPicker.svelte'
  import MoodFace from '../ui/MoodFace.svelte'
  import Sheet from '../ui/Sheet.svelte'

  let { date, onClose }: { date: string; onClose: () => void } = $props()

  const log = $derived(cycleData.logs[date] ?? { date, flow: 'none', symptoms: [], moods: [], note: '' })
  const hasAnyData = $derived(
    log.flow !== 'none' || log.symptoms.length > 0 || log.moods.length > 0 || log.note.trim().length > 0,
  )
  const rel = $derived(formatRelativeDays(date))
  const day = $derived(fromIso(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }))
</script>

<Sheet title={rel} subtitle={day} {onClose}>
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
      <FlowPicker value={log.flow} onPick={(flow) => setFlow(date, flow)} />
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
      <h4>How do you feel?</h4>
      <div class="chips">
        {#each MOOD_OPTIONS as opt (opt.id)}
          <button
            class={['chip mood', log.moods.includes(opt.id) && 'selected']}
            aria-pressed={log.moods.includes(opt.id)}
            onclick={() => toggleMood(date, opt.id)}
          >
            <MoodFace mood={opt.id} size={28} />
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
    display: grid;
    gap: 1.6rem;
  }
  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.4rem;
  }
  h4 {
    margin: 0 0 0.7rem;
    font-size: 1.05rem;
    font-weight: 650;
  }
  .section-head h4 {
    margin: 0;
  }
  .mini-action {
    padding: 0.5rem 0;
    font-size: 0.92rem;
    font-weight: 600;
    color: var(--accent-ink);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .chip {
    min-height: 40px;
    padding: 0 0.95rem;
    border-radius: 999px;
    background: var(--surface);
    font-weight: 550;
  }
  .chip:hover:not(.selected) {
    background: var(--surface-strong);
  }
  .chip.mood {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding-left: 0.4rem;
  }
  .chip.selected {
    background: var(--blush);
    color: var(--accent-ink);
    font-weight: 650;
  }
  .chip.mood.selected {
    --face: var(--surface);
    --face-line: var(--accent-ink);
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 84px;
    padding: 0.85rem 1rem;
    resize: vertical;
    font: inherit;
    font-size: 1rem;
    color: var(--fg);
    background: var(--surface);
    border: none;
    border-radius: 22px;
  }
  textarea::placeholder {
    color: var(--muted);
  }
  .footer {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .footer button {
    height: 48px;
    border-radius: 999px;
    font-weight: 650;
  }
  .done-btn {
    flex: 1;
    max-width: 240px;
    margin-left: auto;
  }
</style>

<script lang="ts">
  import { invoke } from '@tauri-apps/api/core'
  import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog'
  import {
    clearAllData,
    cycleData,
    exportJson,
    importJson,
    loadSampleData,
    updateCycleSettings,
  } from '../cycle/store.svelte'
  import { isWeb } from '../platform/platform'
  import { THEMES, settings } from '../settings/settings.svelte'
  import ConfirmDialog from '../ui/ConfirmDialog.svelte'
  import Icon from '../ui/Icon.svelte'

  let statusMsg = $state<string | null>(null)
  let confirmClear = $state(false)
  let fileInput: HTMLInputElement | undefined = $state()

  function flash(msg: string) {
    statusMsg = msg
    setTimeout(() => {
      if (statusMsg === msg) statusMsg = null
    }, 3200)
  }

  function stepCycle(key: 'defaultCycleLength' | 'defaultPeriodLength' | 'lutealLength', delta: number, min: number, max: number) {
    const next = Math.min(max, Math.max(min, cycleData.settings[key] + delta))
    updateCycleSettings({ [key]: next })
  }

  async function handleExport() {
    const json = exportJson()
    const fileName = `crimson-backup-${new Date().toISOString().slice(0, 10)}.json`
    if (isWeb) {
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
      flash('Backup downloaded')
      return
    }
    try {
      const dest = await saveDialog({
        defaultPath: fileName,
        filters: [{ name: 'JSON backup', extensions: ['json'] }],
      })
      if (!dest) return
      await invoke('export_backup', { path: dest, json })
      flash('Backup saved')
    } catch (e) {
      flash(`Export failed: ${String(e)}`)
    }
  }

  async function handleImport() {
    if (isWeb) {
      fileInput?.click()
      return
    }
    try {
      const selected = await openDialog({
        multiple: false,
        filters: [{ name: 'JSON backup', extensions: ['json'] }],
      })
      if (!selected || Array.isArray(selected)) return
      const text = await invoke<string>('import_backup', { path: selected })
      const res = importJson(text)
      flash(res.ok ? `Imported ${res.days} logged days` : res.error)
    } catch (e) {
      flash(`Import failed: ${String(e)}`)
    }
  }

  async function onFilePicked(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const res = importJson(await file.text())
    flash(res.ok ? `Imported ${res.days} logged days` : res.error)
    input.value = ''
  }
</script>

<div class="settings">
  {#if statusMsg}
    <div class="toast" role="status">{statusMsg}</div>
  {/if}

  <section class="card">
    <h3>Cycle defaults</h3>
    <p class="hint">Used before you have enough logged cycles for automatic averages.</p>

    <div class="row">
      <div>
        <strong>Cycle length</strong>
        <span class="sub">Days from start to next start</span>
      </div>
      <div class="stepper">
        <button aria-label="Decrease cycle length" onclick={() => stepCycle('defaultCycleLength', -1, 18, 45)}>
          <Icon name="minus" size={16} />
        </button>
        <span class="tabular">{cycleData.settings.defaultCycleLength}d</span>
        <button aria-label="Increase cycle length" onclick={() => stepCycle('defaultCycleLength', 1, 18, 45)}>
          <Icon name="plus" size={16} />
        </button>
      </div>
    </div>

    <div class="row">
      <div>
        <strong>Period length</strong>
        <span class="sub">Typical bleeding duration</span>
      </div>
      <div class="stepper">
        <button aria-label="Decrease period length" onclick={() => stepCycle('defaultPeriodLength', -1, 2, 12)}>
          <Icon name="minus" size={16} />
        </button>
        <span class="tabular">{cycleData.settings.defaultPeriodLength}d</span>
        <button aria-label="Increase period length" onclick={() => stepCycle('defaultPeriodLength', 1, 2, 12)}>
          <Icon name="plus" size={16} />
        </button>
      </div>
    </div>

    <div class="row">
      <div>
        <strong>Luteal phase</strong>
        <span class="sub">Days between ovulation and period</span>
      </div>
      <div class="stepper">
        <button aria-label="Decrease luteal length" onclick={() => stepCycle('lutealLength', -1, 10, 18)}>
          <Icon name="minus" size={16} />
        </button>
        <span class="tabular">{cycleData.settings.lutealLength}d</span>
        <button aria-label="Increase luteal length" onclick={() => stepCycle('lutealLength', 1, 10, 18)}>
          <Icon name="plus" size={16} />
        </button>
      </div>
    </div>

    <label class="row toggle-row">
      <div>
        <strong>Show fertile window & ovulation</strong>
        <span class="sub">Highlight estimated fertility dates</span>
      </div>
      <input
        type="checkbox"
        role="switch"
        checked={cycleData.settings.showFertileWindow}
        onchange={(e) => updateCycleSettings({ showFertileWindow: (e.currentTarget as HTMLInputElement).checked })}
      />
    </label>

    <div class="row">
      <div>
        <strong>Week starts on</strong>
        <span class="sub">Calendar column order</span>
      </div>
      <div class="seg">
        <button
          class:active={cycleData.settings.weekStartsOn === 1}
          onclick={() => updateCycleSettings({ weekStartsOn: 1 })}
        >
          Mon
        </button>
        <button
          class:active={cycleData.settings.weekStartsOn === 0}
          onclick={() => updateCycleSettings({ weekStartsOn: 0 })}
        >
          Sun
        </button>
      </div>
    </div>
  </section>

  <section class="card">
    <h3>Appearance</h3>
    <div class="themes">
      {#each THEMES as th (th.id)}
        <button
          class="theme-card"
          class:active={settings.theme === th.id}
          onclick={() => (settings.theme = th.id)}
        >
          <span
            class="swatch"
            style:background={th.palette
              ? th.palette.bg
              : 'linear-gradient(135deg, #fbfaf7 50%, #121212 50%)'}
          >
            <i style:background={th.palette ? th.palette.accent : '#860b1e'}></i>
          </span>
          <span>{th.label}</span>
        </button>
      {/each}
    </div>

    <label class="row toggle-row spaced">
      <div>
        <strong>Animations</strong>
        <span class="sub">Smooth sheet transitions and chart motion</span>
      </div>
      <input
        type="checkbox"
        role="switch"
        checked={settings.animations}
        onchange={(e) => (settings.animations = (e.currentTarget as HTMLInputElement).checked)}
      />
    </label>
  </section>

  <section class="card">
    <h3>Data & backup</h3>
    <p class="hint">
      <Icon name="shield" size={14} />
      All logs are stored privately on this device. No account or cloud sync.
    </p>
    <div class="data-actions">
      <button onclick={handleExport}>
        <Icon name="download" size={16} />
        Export JSON
      </button>
      <button onclick={handleImport}>
        <Icon name="upload" size={16} />
        Import JSON
      </button>
      <button onclick={() => { loadSampleData(); flash('Sample data loaded') }}>
        Load sample data
      </button>
      <button class="danger" onclick={() => (confirmClear = true)}>
        <Icon name="trash" size={16} />
        Clear all data
      </button>
    </div>
    <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={onFilePicked} />
  </section>

  <footer class="about">
    <span>Crimson v{__APP_VERSION__}</span>
    <span>·</span>
    <span>{Object.keys(cycleData.logs).length} days logged</span>
  </footer>
</div>

{#if confirmClear}
  <ConfirmDialog
    title="Clear all data?"
    message="This permanently removes all logged period days, symptoms, moods, and notes from this device. Export a backup first if you want to keep them."
    confirmLabel="Clear all"
    danger={true}
    onConfirm={() => {
      clearAllData()
      confirmClear = false
      flash('All data cleared')
    }}
    onCancel={() => (confirmClear = false)}
  />
{/if}

<style>
  .settings {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .toast {
    padding: 0.65rem 0.95rem;
    border-radius: 12px;
    background: var(--accent);
    color: var(--accent-fg);
    font-size: 0.88rem;
    font-weight: 600;
    text-align: center;
  }
  .card {
    padding: 1.1rem 1.15rem;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 20px;
  }
  h3 {
    margin: 0 0 0.25rem;
    font-size: 0.98rem;
    font-weight: 700;
  }
  .hint {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    margin: 0 0 0.85rem;
    font-size: 0.82rem;
    color: var(--muted);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.72rem 0;
    border-top: 1px solid var(--border);
  }
  .row.spaced {
    margin-top: 0.85rem;
  }
  .row:first-of-type {
    border-top: none;
  }
  .row strong {
    display: block;
    font-size: 0.9rem;
    font-weight: 600;
  }
  .sub {
    display: block;
    font-size: 0.78rem;
    color: var(--muted);
  }
  .toggle-row {
    cursor: pointer;
  }

  .stepper {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-shrink: 0;
  }
  .stepper button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 50%;
    background: var(--bg);
  }
  .stepper span {
    min-width: 34px;
    text-align: center;
    font-weight: 700;
    font-size: 0.9rem;
  }

  .seg {
    display: inline-flex;
    padding: 3px;
    border-radius: 999px;
    background: var(--bg);
    border: 1px solid var(--border);
  }
  .seg button {
    border: none;
    border-radius: 999px;
    padding: 0.32rem 0.75rem;
    font-size: 0.82rem;
    font-weight: 600;
  }
  .seg button.active {
    background: var(--accent);
    color: var(--accent-fg);
  }

  .themes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(105px, 1fr));
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .theme-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.42rem;
    padding: 0.65rem 0.45rem;
    font-size: 0.8rem;
    font-weight: 600;
    border-radius: 14px;
    background: var(--bg);
    border: 1.5px solid var(--border);
  }
  .theme-card.active {
    border-color: var(--accent);
    color: var(--accent);
  }
  .swatch {
    position: relative;
    width: 100%;
    height: 30px;
    border-radius: 9px;
    border: 1px solid color-mix(in srgb, var(--muted) 30%, transparent);
    display: grid;
    place-items: center;
  }
  .swatch i {
    width: 12px;
    height: 12px;
    border-radius: 50%;
  }

  .data-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .data-actions button {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.86rem;
    font-weight: 550;
    background: var(--bg);
  }

  .about {
    display: flex;
    justify-content: center;
    gap: 0.5rem;
    font-size: 0.78rem;
    color: var(--muted);
    padding: 0.5rem 0 0.75rem;
  }
</style>

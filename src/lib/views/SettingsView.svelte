<script lang="ts">
  import { invoke } from '@tauri-apps/api/core'
  import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog'
  import {
    clearAllData,
    cycleData,
    exportJson,
    importJson,
    loadScenario,
    mock,
    updateCycleSettings,
  } from '../cycle/store.svelte'
  import { MOCK, SCENARIOS } from '../cycle/mock'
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
    }, 3000)
  }

  function stepCycle(key: 'defaultCycleLength' | 'defaultPeriodLength' | 'lutealLength', delta: number, min: number, max: number) {
    const next = Math.min(max, Math.max(min, cycleData.settings[key] + delta))
    updateCycleSettings({ [key]: next })
  }

  async function handleExport() {
    if (MOCK) return flash('Mock mode: no file was saved')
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
    if (MOCK) return flash('Mock mode: import is off')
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
      flash(res.ok ? `Imported ${res.days} days` : res.error)
    } catch (e) {
      flash(`Import failed: ${String(e)}`)
    }
  }

  async function onFilePicked(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const res = importJson(await file.text())
    flash(res.ok ? `Imported ${res.days} days` : res.error)
    input.value = ''
  }
</script>

<div class="settings">
  <h1 class="page-title">Settings</h1>

  {#if statusMsg}
    <div class="toast" role="status">{statusMsg}</div>
  {/if}

  {#if MOCK}
    <section class="block mock">
      <h2 class="section-label">Mock data</h2>
      <p>Everything is made up. Pick a state to preview.</p>
      <div class="states">
        {#each SCENARIOS as s (s.id)}
          <button aria-pressed={mock.scenario === s.id} onclick={() => loadScenario(s.id)}>{s.label}</button>
        {/each}
      </div>
    </section>
  {/if}

  <section class="block">
    <h2 class="section-label">Cycle defaults</h2>
    <div class="group">
      <div class="row">
        <div class="row-copy">
          <strong>Cycle length</strong>
          <span class="sub">Start to next start</span>
        </div>
        <div class="stepper">
          <button aria-label="Decrease cycle length" onclick={() => stepCycle('defaultCycleLength', -1, 18, 45)}>
            <Icon name="minus" size={15} />
          </button>
          <span class="tabular">{cycleData.settings.defaultCycleLength}d</span>
          <button aria-label="Increase cycle length" onclick={() => stepCycle('defaultCycleLength', 1, 18, 45)}>
            <Icon name="plus" size={15} />
          </button>
        </div>
      </div>

      <div class="row">
        <div class="row-copy">
          <strong>Period length</strong>
          <span class="sub">Typical duration</span>
        </div>
        <div class="stepper">
          <button aria-label="Decrease period length" onclick={() => stepCycle('defaultPeriodLength', -1, 2, 12)}>
            <Icon name="minus" size={15} />
          </button>
          <span class="tabular">{cycleData.settings.defaultPeriodLength}d</span>
          <button aria-label="Increase period length" onclick={() => stepCycle('defaultPeriodLength', 1, 2, 12)}>
            <Icon name="plus" size={15} />
          </button>
        </div>
      </div>

      <div class="row">
        <div class="row-copy">
          <strong>Luteal phase</strong>
          <span class="sub">Ovulation to period</span>
        </div>
        <div class="stepper">
          <button aria-label="Decrease luteal length" onclick={() => stepCycle('lutealLength', -1, 10, 18)}>
            <Icon name="minus" size={15} />
          </button>
          <span class="tabular">{cycleData.settings.lutealLength}d</span>
          <button aria-label="Increase luteal length" onclick={() => stepCycle('lutealLength', 1, 10, 18)}>
            <Icon name="plus" size={15} />
          </button>
        </div>
      </div>

      <label class="row toggle">
        <div class="row-copy">
          <strong>Fertile window and ovulation</strong>
          <span class="sub">Show estimated dates</span>
        </div>
        <input
          type="checkbox"
          role="switch"
          checked={cycleData.settings.showFertileWindow}
          onchange={(e) => updateCycleSettings({ showFertileWindow: (e.currentTarget as HTMLInputElement).checked })}
        />
      </label>

      <div class="row">
        <div class="row-copy">
          <strong>Week starts on</strong>
        </div>
        <div class="seg">
          <button
            class={cycleData.settings.weekStartsOn === 1 ? 'active' : ''}
            onclick={() => updateCycleSettings({ weekStartsOn: 1 })}
          >
            Mon
          </button>
          <button
            class={cycleData.settings.weekStartsOn === 0 ? 'active' : ''}
            onclick={() => updateCycleSettings({ weekStartsOn: 0 })}
          >
            Sun
          </button>
        </div>
      </div>
    </div>
  </section>

  <section class="block">
    <h2 class="section-label">Appearance</h2>
    <div class="group">
      <div class="themes" role="radiogroup" aria-label="Theme">
        {#each THEMES as th (th.id)}
          <button role="radio" aria-checked={settings.theme === th.id} onclick={() => (settings.theme = th.id)}>
            <span class="swatch" style:background="linear-gradient(135deg, {th.swatch[0]} 50%, {th.swatch[1]} 50%)">
              <i></i>
            </span>
            {th.label}
          </button>
        {/each}
      </div>

      <label class="row toggle">
        <div class="row-copy">
          <strong>Animations</strong>
          <span class="sub">Transitions and motion</span>
        </div>
        <input
          type="checkbox"
          role="switch"
          checked={settings.animations}
          onchange={(e) => (settings.animations = (e.currentTarget as HTMLInputElement).checked)}
        />
      </label>
    </div>
  </section>

  <section class="block">
    <h2 class="section-label">Data and privacy</h2>
    <div class="group">
      <button class="row action-row" onclick={handleExport}>
        <span class="row-icon"><Icon name="download" size={18} /></span>
        <span class="row-copy"><strong>Export backup</strong></span>
        <span class="end"><Icon name="chevronRight" size={16} /></span>
      </button>

      <button class="row action-row" onclick={handleImport}>
        <span class="row-icon"><Icon name="upload" size={18} /></span>
        <span class="row-copy"><strong>Import backup</strong></span>
        <span class="end"><Icon name="chevronRight" size={16} /></span>
      </button>

      <button class="row action-row danger" onclick={() => (confirmClear = true)}>
        <span class="row-icon"><Icon name="trash" size={18} /></span>
        <span class="row-copy"><strong>Clear all data</strong></span>
      </button>
    </div>
    <p class="privacy-note">
      <Icon name="shield" size={14} />
      Stored locally on this device. No account or cloud sync.
    </p>
    <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={onFilePicked} />
  </section>

  <footer class="about">
    <span>Crimson v{__APP_VERSION__}</span>
    <span>{Object.keys(cycleData.logs).length} logged days</span>
  </footer>
</div>

{#if confirmClear}
  <ConfirmDialog
    title="Clear all data?"
    message="This permanently removes all logged period days, symptoms, moods, and notes from this device."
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
    display: grid;
    gap: 2rem;
  }
  .page-title {
    padding-top: 0.4rem;
  }
  .toast {
    position: fixed;
    z-index: 50;
    left: 50%;
    bottom: calc(92px + env(safe-area-inset-bottom));
    translate: -50%;
    padding: 0.7rem 1.2rem;
    border-radius: 999px;
    background: var(--fg);
    color: var(--bg);
    font-weight: 600;
    white-space: nowrap;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    min-height: 62px;
    padding: 0.55rem 0;
    border-radius: 0;
    text-align: left;
  }
  .row-copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    line-height: 1.35;
  }
  .row-copy strong {
    font-weight: 600;
  }
  .sub,
  .mock p {
    font-size: 0.9rem;
    color: var(--muted);
  }
  .toggle {
    cursor: pointer;
  }
  .stepper {
    display: flex;
    align-items: center;
    border-radius: 999px;
    background: var(--bg);
  }
  .stepper button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border-radius: 50%;
  }
  .stepper button:hover {
    background: var(--surface-strong);
  }
  .stepper span {
    min-width: 2.2rem;
    text-align: center;
    font-weight: 700;
  }
  .seg {
    display: flex;
    padding: 3px;
    border-radius: 999px;
    background: var(--bg);
  }
  .seg button {
    height: 38px;
    border-radius: 999px;
    color: var(--muted);
    font-weight: 600;
  }
  .seg button.active {
    background: var(--blush);
    color: var(--accent-ink);
  }

  .mock p {
    margin: -0.5rem 0 0.8rem;
  }
  .states {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }
  .states button {
    min-height: 40px;
    padding: 0 0.95rem;
    border-radius: 999px;
    background: var(--surface);
    font-weight: 550;
  }
  .states button:hover {
    background: var(--surface-strong);
  }
  .states button[aria-pressed='true'] {
    background: var(--blush);
    color: var(--accent-ink);
    font-weight: 650;
  }

  .themes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.4rem;
    padding: 1rem 0;
  }
  .themes button {
    display: grid;
    justify-items: center;
    gap: 0.45rem;
    padding: 0;
    font-size: 0.9rem;
    font-weight: 550;
    color: var(--muted);
  }
  .swatch {
    display: grid;
    place-items: center;
    width: 100%;
    height: 62px;
    border-radius: 20px;
    box-shadow: inset 0 0 0 1px var(--divider);
  }
  .swatch i {
    width: 18px;
    height: 18px;
    border-radius: 0 50% 50% 50%;
    rotate: 45deg;
    background: #a50e26;
  }
  .themes button[aria-checked='true'] {
    color: var(--fg);
    font-weight: 700;
  }
  .themes button[aria-checked='true'] .swatch {
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--fg);
  }

  .row-icon {
    display: grid;
  }
  .end {
    display: grid;
    color: var(--muted);
  }
  .privacy-note {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0.9rem 0 0;
    font-size: 0.9rem;
    color: var(--muted);
  }
  .about {
    display: flex;
    justify-content: space-between;
    padding-bottom: 1rem;
    font-size: 0.9rem;
    color: var(--muted);
  }
  @media (min-width: 820px) {
    .settings {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      column-gap: 3rem;
      align-items: start;
    }
    .page-title,
    .mock,
    .about {
      grid-column: 1 / -1;
    }
    /* Cycle defaults is the tall one; the other two stack beside it. */
    .mock + .block {
      grid-row: span 2;
    }
    .toast {
      bottom: 28px;
    }
  }
</style>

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
    }, 3000)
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
          <strong>Fertile window & ovulation</strong>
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
      <div class="row theme-row">
        <div class="theme-grid">
          {#each THEMES as th (th.id)}
            <button
              class={['theme-item', settings.theme === th.id && 'active']}
              onclick={() => (settings.theme = th.id)}
            >
              <span
                class="swatch"
                style:background={th.palette
                  ? th.palette.bg
                  : 'linear-gradient(135deg, #fbfaf7 50%, #0f0f10 50%)'}
              >
                <i style:background={th.palette ? th.palette.accent : '#860b1e'}></i>
              </span>
              <span class="th-label">{th.label}</span>
            </button>
          {/each}
        </div>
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
    <h2 class="section-label">Data & privacy</h2>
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

      <button class="row action-row" onclick={() => { loadSampleData(); flash('Sample data loaded') }}>
        <span class="row-icon"><Icon name="sparkle" size={18} /></span>
        <span class="row-copy"><strong>Load sample data</strong></span>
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
    <span>·</span>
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
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }
  .toast {
    padding: 0.65rem 1rem;
    border-radius: 14px;
    background: var(--accent);
    color: var(--accent-fg);
    font-size: 0.88rem;
    font-weight: 600;
    text-align: center;
  }
  .block {
    display: flex;
    flex-direction: column;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.9rem;
    padding: 0.88rem 1rem;
    min-height: 54px;
  }
  .row-copy {
    flex: 1;
    min-width: 0;
  }
  .row-copy strong {
    display: block;
    font-size: 0.94rem;
    font-weight: 550;
  }
  .sub {
    display: block;
    font-size: 0.79rem;
    color: var(--muted);
  }
  .toggle {
    cursor: pointer;
  }

  /* Compact native pill stepper */
  .stepper {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    padding: 0.2rem;
    border-radius: 999px;
    background: var(--bg);
    flex-shrink: 0;
  }
  .stepper button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    color: var(--fg);
  }
  .stepper button:hover {
    background: var(--surface-strong);
  }
  .stepper span {
    min-width: 34px;
    text-align: center;
    font-size: 0.88rem;
    font-weight: 650;
  }

  .seg {
    display: inline-flex;
    padding: 3px;
    border-radius: 999px;
    background: var(--bg);
  }
  .seg button {
    border-radius: 999px;
    padding: 0.34rem 0.85rem;
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--muted);
  }
  .seg button.active {
    background: var(--accent);
    color: var(--accent-fg);
  }

  .theme-row {
    padding: 0.95rem 0.85rem;
  }
  .theme-grid {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.65rem 0.4rem;
  }
  .theme-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.38rem;
    padding: 0.35rem 0.2rem;
    border-radius: 12px;
  }
  .swatch {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fg) 16%, transparent);
    transition: box-shadow 160ms ease, transform 160ms ease;
  }
  .theme-item.active .swatch {
    box-shadow: 0 0 0 2.5px var(--surface), 0 0 0 4.5px var(--accent);
  }
  .swatch i {
    width: 14px;
    height: 14px;
    border-radius: 50%;
  }
  .th-label {
    font-size: 0.76rem;
    font-weight: 550;
    color: var(--muted);
  }
  .theme-item.active .th-label {
    color: var(--fg);
    font-weight: 650;
  }

  .action-row {
    width: 100%;
    border-radius: 0;
    text-align: left;
    padding: 0.85rem 1rem;
  }
  .action-row:hover {
    background: var(--surface-strong);
  }
  .row-icon {
    display: grid;
    place-items: center;
    color: var(--muted);
  }
  .action-row.danger .row-icon {
    color: #cf3644;
  }
  .end {
    color: var(--muted);
    opacity: 0.6;
  }
  .privacy-note {
    display: flex;
    align-items: center;
    gap: 0.38rem;
    margin: 0.6rem 0.35rem 0;
    font-size: 0.78rem;
    color: var(--muted);
  }

  .about {
    display: flex;
    justify-content: center;
    gap: 0.45rem;
    font-size: 0.78rem;
    color: var(--muted);
    padding: 0.25rem 0 0.75rem;
  }
</style>

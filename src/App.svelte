<script lang="ts">
  import { onBackButtonPress } from '@tauri-apps/api/app'
  import { getCurrentWindow } from '@tauri-apps/api/window'
  import { onMount } from 'svelte'
  import { hydrateFromBackend } from './lib/cycle/store.svelte'
  import { isMobile } from './lib/platform/platform'
  import { applySettings } from './lib/settings/settings.svelte'
  import Icon, { type IconName } from './lib/ui/Icon.svelte'
  import TitleBar from './lib/ui/TitleBar.svelte'
  import CalendarView from './lib/views/CalendarView.svelte'
  import DayLogSheet from './lib/views/DayLogSheet.svelte'
  import InsightsView from './lib/views/InsightsView.svelte'
  import SettingsView from './lib/views/SettingsView.svelte'
  import TodayView from './lib/views/TodayView.svelte'

  type Tab = 'today' | 'calendar' | 'insights' | 'settings'
  const TABS: { id: Tab; label: string; icon: IconName }[] = [
    { id: 'today', label: 'Today', icon: 'today' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar' },
    { id: 'insights', label: 'Insights', icon: 'insights' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ]

  let tab = $state<Tab>('today')
  let editingDate = $state<string | null>(null)

  const pageTitle = $derived(TABS.find((t) => t.id === tab)?.label ?? '')

  $effect(() => {
    applySettings()
  })

  onMount(() => {
    hydrateFromBackend()
    if (!isMobile) return
    const listener = onBackButtonPress(() => {
      if (editingDate) editingDate = null
      else if (tab !== 'today') tab = 'today'
      else getCurrentWindow().close()
    })
    return () => {
      listener.then((l) => l.unregister())
    }
  })
</script>

<div class="app-shell">
  <TitleBar title={pageTitle} />

  <main class="scroll-area">
    <div class="container">
      {#if tab === 'today'}
        <TodayView
          onOpenDay={(date) => (editingDate = date)}
          onOpenCalendar={() => (tab = 'calendar')}
        />
      {:else if tab === 'calendar'}
        <CalendarView onOpenDay={(date) => (editingDate = date)} />
      {:else if tab === 'insights'}
        <InsightsView
          onOpenDay={(date) => (editingDate = date)}
          onOpenCalendar={() => (tab = 'calendar')}
        />
      {:else}
        <SettingsView />
      {/if}
    </div>
  </main>

  <nav class="tabbar" aria-label="Primary navigation">
    <div class="tab-inner">
      {#each TABS as item (item.id)}
        <button
          class="tab-btn"
          class:active={tab === item.id}
          aria-current={tab === item.id ? 'page' : undefined}
          onclick={() => (tab = item.id)}
        >
          <Icon name={item.icon} size={20} />
          <span>{item.label}</span>
        </button>
      {/each}
    </div>
  </nav>
</div>

{#if editingDate}
  <DayLogSheet date={editingDate} onClose={() => (editingDate = null)} />
{/if}

<style>
  .app-shell {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .scroll-area {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1.1rem 1rem 1.5rem;
  }
  .container {
    width: 100%;
    max-width: 680px;
    margin: 0 auto;
  }

  .tabbar {
    flex-shrink: 0;
    border-top: 1px solid var(--border);
    background: color-mix(in srgb, var(--bg) 92%, var(--surface));
    backdrop-filter: blur(12px);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .tab-inner {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    max-width: 680px;
    margin: 0 auto;
    padding: 0.35rem 0.5rem;
    gap: 0.25rem;
  }
  .tab-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.2rem;
    padding: 0.45rem 0.25rem;
    border: none;
    border-radius: 14px;
    background: transparent;
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 600;
  }
  .tab-btn:hover {
    color: var(--fg);
    background: color-mix(in srgb, var(--fg) 6%, transparent);
  }
  .tab-btn.active {
    color: var(--accent);
    background: var(--accent-soft);
  }

  :global(html.mobile) .tab-btn {
    padding: 0.55rem 0.25rem;
    font-size: 0.74rem;
  }
</style>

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
  <TitleBar />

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
          class={['tab-btn', tab === item.id && 'active']}
          aria-current={tab === item.id ? 'page' : undefined}
          onclick={() => (tab = item.id)}
        >
          <span class="pill">
            <Icon name={item.icon} size={20} />
          </span>
          <span class="tab-label">{item.label}</span>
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
    padding: 0.35rem 1.25rem 1.75rem;
  }
  .container {
    width: 100%;
    max-width: 600px;
    margin: 0 auto;
  }

  /* Native Material 3-inspired bottom navigation bar: slim capsule behind icon only */
  .tabbar {
    flex-shrink: 0;
    border-top: 1px solid var(--divider);
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .tab-inner {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    max-width: 600px;
    margin: 0 auto;
    padding: 0.5rem 0.4rem 0.45rem;
  }
  .tab-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.22rem;
    padding: 0.1rem 0;
    border-radius: 14px;
    color: var(--muted);
    font-size: 0.72rem;
    font-weight: 550;
  }
  .tab-btn:active {
    transform: none;
  }
  .pill {
    display: grid;
    place-items: center;
    width: 56px;
    height: 30px;
    border-radius: 999px;
    transition: background-color 180ms cubic-bezier(0.2, 0.8, 0.2, 1), color 180ms ease;
  }
  .tab-btn:hover .pill {
    background: color-mix(in srgb, var(--fg) 5%, transparent);
  }
  .tab-btn.active {
    color: var(--fg);
    font-weight: 650;
  }
  .tab-btn.active .pill {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .tab-label {
    letter-spacing: 0.01em;
  }
</style>

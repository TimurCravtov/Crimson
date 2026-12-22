<script lang="ts">
  import { onBackButtonPress } from '@tauri-apps/api/app'
  import { getCurrentWindow } from '@tauri-apps/api/window'
  import { onMount } from 'svelte'
  import { hydrateFromBackend } from './lib/cycle/store.svelte'
  import { isMobile } from './lib/platform/platform'
  import { partnerTokenInUrl, sharing, currentShare, upload } from './lib/share/server.svelte'
  import { applySettings } from './lib/settings/settings.svelte'
  import Icon, { type IconName } from './lib/ui/Icon.svelte'
  import TitleBar from './lib/ui/TitleBar.svelte'
  import CalendarView from './lib/views/CalendarView.svelte'
  import DayLogSheet from './lib/views/DayLogSheet.svelte'
  import InsightsView from './lib/views/InsightsView.svelte'
  import PartnerPage from './lib/views/PartnerPage.svelte'
  import PartnerTab from './lib/views/PartnerTab.svelte'
  import SettingsView from './lib/views/SettingsView.svelte'
  import TodayView from './lib/views/TodayView.svelte'

  type Tab = 'today' | 'calendar' | 'insights' | 'partner' | 'settings'
  const TABS: { id: Tab; label: string; icon: IconName }[] = [
    { id: 'today', label: 'Today', icon: 'today' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar' },
    { id: 'insights', label: 'Insights', icon: 'insights' },
    { id: 'partner', label: 'Partner', icon: 'partner' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ]

  let tab = $state<Tab>('today')
  let editingDate = $state<string | null>(null)

  $effect(() => {
    applySettings()
  })

  // A partner link opens this same app as a read-only page.
  let partnerToken = $state(partnerTokenInUrl())

  // Keep the server up to date with every change, once typing or tapping pauses.
  let uploaded = ''
  $effect(() => {
    if (partnerToken || !sharing.connection) return
    const next = sharing.connection.ownerKey + JSON.stringify(currentShare())
    if (next === uploaded) return
    const timer = setTimeout(() => {
      uploaded = next
      upload()
    }, 800)
    return () => clearTimeout(timer)
  })
  const refresh = () => {
    if (!partnerToken && document.visibilityState === 'visible') upload()
  }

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

<svelte:window onhashchange={() => (partnerToken = partnerTokenInUrl())} ononline={refresh} />
<svelte:document onvisibilitychange={refresh} />

{#if partnerToken}
<div class="app-shell guest">
  <TitleBar />
  <main class="scroll-area"><div class="container"><PartnerPage token={partnerToken} /></div></main>
</div>
{:else}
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
      {:else if tab === 'partner'}
        <PartnerTab />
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
{/if}

{#if editingDate}
  <DayLogSheet date={editingDate} onClose={() => (editingDate = null)} />
{/if}

<style>
  .app-shell {
    height: 100%;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
  }
  .scroll-area {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.25rem 1.25rem 2rem;
  }
  .container {
    width: 100%;
    max-width: 560px;
    height: 100%;
    margin: 0 auto;
  }

  .tabbar {
    border-top: 1px solid var(--divider);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .tab-inner {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    max-width: 560px;
    margin: 0 auto;
  }
  .tab-btn {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.75rem 0 0.6rem;
    color: var(--muted);
    font-size: 0.82rem;
    font-weight: 550;
  }
  .tab-btn:hover,
  .tab-btn.active {
    color: var(--fg);
  }
  .tab-btn.active {
    font-weight: 700;
  }
  /* A drop hangs from the edge above the open tab */
  .tab-btn.active::before {
    content: '';
    position: absolute;
    top: 1px;
    width: 8px;
    height: 8px;
    border-radius: 0 50% 50% 50%;
    rotate: 45deg;
    background: var(--accent-ink);
  }
  .pill {
    display: grid;
  }

  @media (min-width: 820px) {
    .app-shell {
      grid-template: auto minmax(0, 1fr) / 104px minmax(0, 1fr);
    }
    .app-shell > :global(.shell) {
      grid-column: 1 / -1;
    }
    .scroll-area {
      grid-area: 2 / 2;
      padding: 0.5rem 2.5rem 2.5rem 1.5rem;
    }
    .container {
      max-width: 940px;
    }
    .guest .scroll-area {
      grid-column: 1 / -1;
    }
    .guest .container {
      max-width: 480px;
    }
    .tabbar {
      grid-area: 2 / 1;
      border: none;
    }
    .tab-inner {
      grid-template-columns: 1fr;
      gap: 0.4rem;
      padding-top: 0.5rem;
    }
    .tab-btn.active::before {
      top: 20px;
      left: 16px;
      rotate: 135deg;
    }
  }
</style>

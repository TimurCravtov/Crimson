<script lang="ts">
  import { getCurrentWindow } from '@tauri-apps/api/window'
  import logo from '../../assets/logo.png'
  import { fullscreen, toggleFullscreen } from '../platform/fullscreen.svelte'
  import { isMobile, isWeb } from '../platform/platform'
  import Icon from './Icon.svelte'

  let { title = '' }: { title?: string } = $props()

  // Custom frameless title bar on Windows desktop (matching Readahead); clean toolbar on mobile & web.
  const custom = !isWeb && !isMobile && navigator.userAgent.includes('Windows')
  const win = getCurrentWindow()
  let maximized = $state(false)

  $effect(() => {
    if (!custom) return
    const sync = async () => (maximized = await win.isMaximized())
    sync()
    const unlisten = win.onResized(sync)
    return () => {
      unlisten.then((f) => f())
    }
  })
</script>

<div class="shell">
  {#if custom}
    <div class="titlebar" data-tauri-drag-region>
      <img class="logo" src={logo} alt="Crimson" data-tauri-drag-region />
      <span class="app" data-tauri-drag-region>Crimson</span>
      {#if title}
        <span class="sep" data-tauri-drag-region>·</span>
        <span class="subtitle" data-tauri-drag-region>{title}</span>
      {/if}
      <div class="spacer" data-tauri-drag-region></div>
      <button
        class="ghost nav"
        onclick={toggleFullscreen}
        title="{fullscreen.on ? 'Exit full screen' : 'Full screen'} (F11)"
        aria-label="Full screen"
      >
        <Icon name={fullscreen.on ? 'exitFullscreen' : 'fullscreen'} size={17} />
      </button>
      <div class="controls">
        <button aria-label="Minimize" onclick={() => win.minimize()}>
          <Icon name="minimize" size={16} />
        </button>
        <button aria-label={maximized ? 'Restore' : 'Maximize'} onclick={() => win.toggleMaximize()}>
          <Icon name={maximized ? 'restore' : 'maximize'} size={15} />
        </button>
        <button class="close" aria-label="Close" onclick={() => win.close()}>
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  {:else}
    <div class="toolbar">
      <div class="brand">
        <img class="logo" src={logo} alt="Crimson" />
        <span class="app">Crimson</span>
      </div>
      {#if title}
        <span class="subtitle">{title}</span>
      {/if}
      <div class="spacer"></div>
      {#if !isMobile}
        <button class="ghost nav" onclick={toggleFullscreen} title="Full screen" aria-label="Full screen">
          <Icon name={fullscreen.on ? 'exitFullscreen' : 'fullscreen'} size={17} />
        </button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .shell {
    flex-shrink: 0;
    background: var(--bg);
    padding-top: env(safe-area-inset-top);
    border-bottom: 1px solid var(--border);
  }
  .titlebar,
  .toolbar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: 46px;
    padding-left: 0.85rem;
    user-select: none;
  }
  .toolbar {
    padding-right: 0.85rem;
    justify-content: space-between;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }
  .logo {
    width: 24px;
    height: 24px;
    object-fit: contain;
  }
  .app {
    font-weight: 700;
    font-size: 0.96rem;
    letter-spacing: -0.015em;
  }
  .sep {
    color: var(--muted);
    font-size: 0.9rem;
  }
  .subtitle {
    color: var(--muted);
    font-size: 0.88rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .spacer {
    flex: 1;
    height: 100%;
  }
  :global(.ghost.nav) {
    width: 36px;
    padding: 0;
    justify-content: center;
  }
  .controls {
    display: flex;
    align-self: stretch;
    gap: 2px;
    padding: 4px;
  }
  .controls button {
    display: grid;
    place-items: center;
    width: 44px;
    padding: 0;
    border: none;
    border-radius: 8px;
    color: var(--fg);
    background: transparent;
  }
  .controls button:hover {
    background: color-mix(in srgb, var(--fg) 10%, transparent);
    color: var(--fg);
  }
  .controls .close:hover {
    background: #d93848;
    color: #fff;
  }
  :global(html.mobile) .toolbar {
    height: 52px;
    padding: 0 1rem;
  }
  :global(html.mobile) .logo {
    width: 26px;
    height: 26px;
  }
  :global(html.mobile) .app {
    font-size: 1.05rem;
  }
</style>

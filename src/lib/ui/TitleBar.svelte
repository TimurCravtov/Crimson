<script lang="ts">
  import { getCurrentWindow } from '@tauri-apps/api/window'
  import logo from '../../assets/logo.png'
  import { fullscreen, toggleFullscreen } from '../platform/fullscreen.svelte'
  import { isMobile, isWeb } from '../platform/platform'
  import Icon from './Icon.svelte'

  // Custom frameless title bar on Windows desktop (matching Readahead); whisper-quiet safe-area bar on mobile & web.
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

<div class={['shell', custom && 'desktop']}>
  {#if custom}
    <div class="titlebar" data-tauri-drag-region>
      <span class="mark" style:--logo="url({logo})" data-tauri-drag-region></span>
      <span class="app" data-tauri-drag-region>Crimson</span>
      <div class="spacer" data-tauri-drag-region></div>
      <button
        class="ghost nav"
        onclick={toggleFullscreen}
        title="{fullscreen.on ? 'Exit full screen' : 'Full screen'} (F11)"
        aria-label="Full screen"
      >
        <Icon name={fullscreen.on ? 'exitFullscreen' : 'fullscreen'} size={16} />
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
    <div class="topbar">
      <div class="brand">
        <span class="mark" style:--logo="url({logo})"></span>
        <span class="app">Crimson</span>
      </div>
      {#if !isMobile}
        <button class="ghost nav" onclick={toggleFullscreen} title="Full screen" aria-label="Full screen">
          <Icon name={fullscreen.on ? 'exitFullscreen' : 'fullscreen'} size={16} />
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
  }
  .shell.desktop {
    border-bottom: 1px solid var(--divider);
  }
  .titlebar,
  .topbar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    height: 44px;
    padding-left: 1.1rem;
    user-select: none;
  }
  .topbar {
    padding: 0 1.25rem;
    height: 48px;
    justify-content: space-between;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }
  /* Renders the emblem in the active theme's accent so it stays crisp in both light and dark modes. */
  .mark {
    display: inline-block;
    width: 21px;
    height: 21px;
    flex-shrink: 0;
    background: var(--accent);
    -webkit-mask: var(--logo) center / contain no-repeat;
    mask: var(--logo) center / contain no-repeat;
  }
  .app {
    font-weight: 700;
    font-size: 0.94rem;
    letter-spacing: -0.02em;
    color: var(--fg);
  }
  .spacer {
    flex: 1;
    height: 100%;
  }
  :global(.ghost.nav) {
    width: 34px;
    padding: 0;
    justify-content: center;
    color: var(--muted);
  }
  .controls {
    display: flex;
    align-self: stretch;
    gap: 1px;
    padding: 3px;
  }
  .controls button {
    display: grid;
    place-items: center;
    width: 44px;
    padding: 0;
    border-radius: 8px;
    color: var(--fg);
  }
  .controls button:hover {
    background: color-mix(in srgb, var(--fg) 8%, transparent);
  }
  .controls .close:hover {
    background: #d93848;
    color: #fff;
  }
  :global(html.mobile) .topbar {
    height: 42px;
    padding: 0 1.25rem;
  }
  :global(html.mobile) .mark {
    width: 19px;
    height: 19px;
  }
  :global(html.mobile) .app {
    font-size: 0.88rem;
    color: var(--muted);
    font-weight: 650;
  }
</style>

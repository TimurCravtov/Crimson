<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cubicOut } from 'svelte/easing'
  import { fade } from 'svelte/transition'
  import { isMobile } from '../platform/platform'
  import { settings } from '../settings/settings.svelte'
  import Icon from './Icon.svelte'

  let {
    title,
    subtitle,
    onClose,
    children,
  }: {
    title: string
    subtitle?: string
    onClose: () => void
    children: Snippet
  } = $props()

  const time = (ms: number) => (settings.animations ? ms : 0)

  let pulled = $state(0)
  let startY: number | null = null

  function keydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
    }
  }

  function touchStart(e: TouchEvent) {
    if (!isMobile) return
    startY = e.touches[0].clientY
  }

  function touchMove(e: TouchEvent) {
    if (startY === null) return
    const dy = e.touches[0].clientY - startY
    if (dy > 0) pulled = dy
  }

  function touchEnd() {
    if (pulled > 90) onClose()
    else pulled = 0
    startY = null
  }

  const rise = (_node: Element) => ({
    duration: time(isMobile ? 250 : 180),
    easing: cubicOut,
    css: (t: number, u: number) =>
      isMobile
        ? `translate: 0 ${u * 100}%`
        : `opacity: ${t}; scale: ${0.96 + 0.04 * t}`,
  })
</script>

<svelte:window onkeydown={keydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={onClose} transition:fade={{ duration: time(180) }}></div>

<div class={['host', isMobile && 'mobile']}>
  <div
    class={['panel', pulled > 0 && 'pulled']}
    style:translate={isMobile && pulled > 0 ? `0 ${pulled}px` : undefined}
    role="dialog"
    aria-modal="true"
    aria-label={title}
    transition:rise
  >
    {#if isMobile}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="grip"
        ontouchstart={touchStart}
        ontouchmove={touchMove}
        ontouchend={touchEnd}
        ontouchcancel={touchEnd}
      >
        <div class="handle"></div>
      </div>
    {/if}
    <header>
      <div>
        <h3>{title}</h3>
        {#if subtitle}<p>{subtitle}</p>{/if}
      </div>
      <button class="close-btn" aria-label="Close" onclick={onClose}>
        <Icon name="close" size={18} />
      </button>
    </header>
    <div class="content">
      {@render children()}
    </div>
  </div>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgb(0 0 0 / 0.4);
  }
  .host {
    position: fixed;
    inset: 0;
    z-index: 91;
    display: grid;
    place-items: center;
    padding: 1rem;
    pointer-events: none;
  }
  .host.mobile {
    align-items: end;
    justify-items: stretch;
    padding: 0;
  }
  .panel {
    pointer-events: auto;
    width: 100%;
    max-width: 480px;
    max-height: min(86dvh, 720px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--bg);
    color: var(--fg);
    border-radius: 32px;
    box-shadow: var(--shadow);
  }
  .host.mobile .panel {
    max-width: none;
    max-height: 88dvh;
    border-radius: 34px 34px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
    transition: translate 180ms ease-out;
  }
  .panel.pulled {
    transition: none;
  }
  .grip {
    padding: 0.7rem 0 0.35rem;
    touch-action: none;
  }
  .handle {
    width: 36px;
    height: 4px;
    margin: 0 auto;
    border-radius: 999px;
    background: color-mix(in srgb, var(--fg) 26%, transparent);
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.9rem 1rem 0.65rem 1.25rem;
  }
  .host.mobile header {
    padding-top: 0.35rem;
  }
  h3 {
    margin: 0;
    font-family: var(--display);
    font-size: 1.75rem;
    font-weight: 500;
    line-height: 1.05;
  }
  header p {
    margin: 0.15rem 0 0;
    color: var(--muted);
  }
  .close-btn {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: none;
    border-radius: 50%;
    color: var(--muted);
  }
  .close-btn:hover {
    background: color-mix(in srgb, var(--fg) 9%, transparent);
    color: var(--fg);
  }
  .content {
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 1rem 1.25rem 1.25rem;
  }
</style>

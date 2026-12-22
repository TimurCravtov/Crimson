<script lang="ts">
  export type IconName =
    | 'today'
    | 'calendar'
    | 'insights'
    | 'settings'
    | 'partner'
    | 'drop'
    | 'sparkle'
    | 'chevronLeft'
    | 'chevronRight'
    | 'plus'
    | 'minus'
    | 'check'
    | 'close'
    | 'minimize'
    | 'maximize'
    | 'restore'
    | 'fullscreen'
    | 'exitFullscreen'
    | 'download'
    | 'upload'
    | 'trash'
    | 'note'
    | 'shield'

  let { name, size = 20 }: { name: IconName; size?: number } = $props()
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'today'}
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5v4.5l3 1.8" />
  {:else if name === 'calendar'}
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M8 3v4M16 3v4M3.5 9.8h17" />
  {:else if name === 'insights'}
    <path d="M4.5 19.5h15" />
    <rect x="6" y="12" width="3" height="7.5" rx="1" />
    <rect x="10.5" y="6.5" width="3" height="13" rx="1" />
    <rect x="15" y="9.5" width="3" height="10" rx="1" />
  {:else if name === 'settings'}
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
  {:else if name === 'partner'}
    <path d="M12 20c-4.9-3.5-8.3-6.6-8.3-10.4A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.3 2.4C20.3 13.4 16.9 16.5 12 20Z" />
  {:else if name === 'drop'}
    <path d="M12 3.2c-3.8 4.9-6.2 8-6.2 11a6.2 6.2 0 0 0 12.4 0c0-3-2.4-6.1-6.2-11Z" />
  {:else if name === 'sparkle'}
    <path d="M12 3.5l1.9 5.4L19.5 11l-5.6 2.1L12 18.5l-1.9-5.4L4.5 11l5.6-2.1Z" />
  {:else if name === 'chevronLeft'}
    <path d="m14.5 6-6 6 6 6" />
  {:else if name === 'chevronRight'}
    <path d="m9.5 6 6 6-6 6" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'minus'}
    <path d="M5 12h14" />
  {:else if name === 'check'}
    <path d="m5 12.5 4.2 4.2L19 7" />
  {:else if name === 'close'}
    <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
  {:else if name === 'minimize'}
    <path d="M6 12h12" />
  {:else if name === 'maximize'}
    <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
  {:else if name === 'restore'}
    <rect x="6" y="8.5" width="9.5" height="9.5" rx="1.5" />
    <path d="M9.5 8.5V7a1.5 1.5 0 0 1 1.5-1.5h5.5A1.5 1.5 0 0 1 18 7v5.5a1.5 1.5 0 0 1-1.5 1.5H15.5" />
  {:else if name === 'fullscreen'}
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  {:else if name === 'exitFullscreen'}
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
  {:else if name === 'download'}
    <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19.5h14" />
  {:else if name === 'upload'}
    <path d="M12 15V4m0 0-4 4m4-4 4 4M5 19.5h14" />
  {:else if name === 'trash'}
    <path d="M4.5 7h15M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M7 7l1 12.5A1.5 1.5 0 0 0 9.5 21h5a1.5 1.5 0 0 0 1.5-1.5L17 7" />
  {:else if name === 'note'}
    <path d="M6 4h8l4 4v12a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20V5.5A1.5 1.5 0 0 1 6 4Z" />
    <path d="M13.5 4v4.5H18M8.5 13h7M8.5 16.5h4.5" />
  {:else if name === 'shield'}
    <path d="M12 3.5 5 6.3v5.4c0 4.4 2.9 7.8 7 8.8 4.1-1 7-4.4 7-8.8V6.3L12 3.5Z" />
    <path d="m9.2 12 1.9 1.9 3.7-3.9" />
  {/if}
</svg>

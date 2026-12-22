export type ThemeName = 'system' | 'light' | 'dark' | 'black'

/** Every theme is a pair of neutral grays; the colours themselves live in style.css under [data-theme]. */
export const THEMES: { id: ThemeName; label: string; swatch: [string, string] }[] = [
  { id: 'system', label: 'System', swatch: ['#f0f0f0', '#1b1b1b'] },
  { id: 'light', label: 'Ash', swatch: ['#f0f0f0', '#ffffff'] },
  { id: 'dark', label: 'Graphite', swatch: ['#1b1b1b', '#363636'] },
  { id: 'black', label: 'Black', swatch: ['#000000', '#282828'] },
]

const KEY = 'crimson-ui-settings'

export interface UiSettings {
  theme: ThemeName
  animations: boolean
}

const DEFAULTS: UiSettings = {
  theme: 'system',
  animations: true,
}

function load(): UiSettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw)
    return {
      theme: THEMES.some((t) => t.id === parsed.theme) ? parsed.theme : 'system',
      animations: typeof parsed.animations === 'boolean' ? parsed.animations : true,
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export const settings = $state<UiSettings>(load())

const prefersDark = window.matchMedia('(prefers-color-scheme: dark)')
const system = $state({ dark: prefersDark.matches })
prefersDark.addEventListener('change', (e) => (system.dark = e.matches))

export function applySettings() {
  const root = document.documentElement
  root.dataset.theme = settings.theme === 'system' ? (system.dark ? 'dark' : 'light') : settings.theme
  root.classList.toggle('no-motion', !settings.animations)
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim())

  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors
  }
}

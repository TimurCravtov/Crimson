export type ThemeName = 'system' | 'light' | 'dark' | 'sepia' | 'midnight' | 'black'

export interface Palette {
  bg: string
  surface: string
  surfaceStrong: string
  fg: string
  muted: string
  accent: string
  accentFg: string
  fertile: string
  ovulation: string
  dark: boolean
}

export const THEMES: { id: ThemeName; label: string; palette: Palette | null }[] = [
  { id: 'system', label: 'System', palette: null },
  {
    id: 'light',
    label: 'Paper',
    palette: {
      bg: '#fbfaf7',
      surface: '#f4f1ec',
      surfaceStrong: '#eae5dd',
      fg: '#1d1d1b',
      muted: '#77756e',
      accent: '#860b1e',
      accentFg: '#fbfaf7',
      fertile: '#2f7d6d',
      ovulation: '#b7791f',
      dark: false,
    },
  },
  {
    id: 'sepia',
    label: 'Warm Sepia',
    palette: {
      bg: '#f4ecd8',
      surface: '#ebe1ca',
      surfaceStrong: '#dfd2b5',
      fg: '#3c2e20',
      muted: '#82715b',
      accent: '#8e1b24',
      accentFg: '#f4ecd8',
      fertile: '#2d6a5c',
      ovulation: '#9d6616',
      dark: false,
    },
  },
  {
    id: 'dark',
    label: 'Charcoal',
    palette: {
      bg: '#121212',
      surface: '#1b1a1b',
      surfaceStrong: '#262426',
      fg: '#e8e5df',
      muted: '#928e88',
      accent: '#df4b5f',
      accentFg: '#121212',
      fertile: '#5ec2ab',
      ovulation: '#e8b355',
      dark: true,
    },
  },
  {
    id: 'midnight',
    label: 'Midnight',
    palette: {
      bg: '#10141f',
      surface: '#181e2c',
      surfaceStrong: '#222a3d',
      fg: '#e4e8f1',
      muted: '#8591aa',
      accent: '#ec5b70',
      accentFg: '#10141f',
      fertile: '#5cc8b4',
      ovulation: '#eab860',
      dark: true,
    },
  },
  {
    id: 'black',
    label: 'AMOLED',
    palette: {
      bg: '#000000',
      surface: '#0e0e0f',
      surfaceStrong: '#1a1a1c',
      fg: '#e4e4e4',
      muted: '#808084',
      accent: '#eb4d63',
      accentFg: '#000000',
      fertile: '#5bc4ad',
      ovulation: '#e8b355',
      dark: true,
    },
  },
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

const VARS = [
  '--bg',
  '--surface',
  '--surface-strong',
  '--fg',
  '--muted',
  '--accent',
  '--accent-fg',
  '--fertile',
  '--ovulation',
] as const

export function applySettings() {
  const root = document.documentElement
  root.dataset.theme = settings.theme
  root.classList.toggle('no-motion', !settings.animations)

  const theme = THEMES.find((t) => t.id === settings.theme)
  if (!theme?.palette) {
    for (const v of VARS) root.style.removeProperty(v)
    root.style.removeProperty('color-scheme')
  } else {
    const p = theme.palette
    root.style.setProperty('--bg', p.bg)
    root.style.setProperty('--surface', p.surface)
    root.style.setProperty('--surface-strong', p.surfaceStrong)
    root.style.setProperty('--fg', p.fg)
    root.style.setProperty('--muted', p.muted)
    root.style.setProperty('--accent', p.accent)
    root.style.setProperty('--accent-fg', p.accentFg)
    root.style.setProperty('--fertile', p.fertile)
    root.style.setProperty('--ovulation', p.ovulation)
    root.style.setProperty('color-scheme', p.dark ? 'dark' : 'light')
  }

  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota errors
  }
}

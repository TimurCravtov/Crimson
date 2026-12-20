/** A phone or tablet (Android / iOS). */
export const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

/** The web version (`vite --mode web`): running in a browser with no Tauri backend. */
export const isWeb = import.meta.env.MODE === 'web'

// Mobile styles hang off this class on <html>.
if (isMobile) document.documentElement.classList.add('mobile')

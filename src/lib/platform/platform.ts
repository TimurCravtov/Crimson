/** A phone or tablet (Android / iOS). */
export const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

/** The web version (`vite --mode web`, or `demo` for the website): running in a browser with no Tauri backend. */
export const isWeb = import.meta.env.MODE === 'web' || import.meta.env.MODE === 'demo'

// Mobile styles hang off this class on <html>.
if (isMobile) document.documentElement.classList.add('mobile')

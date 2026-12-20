import { getCurrentWindow } from '@tauri-apps/api/window'
import { isMobile, isWeb } from './platform'

export const fullscreen = $state({ on: false })

export async function toggleFullscreen() {
  if (isMobile) return
  if (isWeb) {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {})
      fullscreen.on = false
    } else {
      await document.documentElement.requestFullscreen().catch(() => {})
      fullscreen.on = !!document.fullscreenElement
    }
    return
  }
  const win = getCurrentWindow()
  const next = !(await win.isFullscreen())
  await win.setFullscreen(next)
  fullscreen.on = next
}

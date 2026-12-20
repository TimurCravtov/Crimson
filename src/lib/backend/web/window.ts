export function getCurrentWindow() {
  return {
    isMaximized: async () => false,
    isFullscreen: async () => !!document.fullscreenElement,
    setFullscreen: async (on: boolean) => {
      if (on) await document.documentElement.requestFullscreen?.()
      else if (document.fullscreenElement) await document.exitFullscreen?.()
    },
    onResized: async (_cb: () => void) => () => {},
    minimize: async () => {},
    toggleMaximize: async () => {},
    close: async () => {},
  }
}

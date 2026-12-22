import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// Keep every :hover style restricted to devices with a real pointer so touch screens never get sticky hover states.
const hoverOnlyWithPointer = () => ({
  postcssPlugin: 'hover-only-with-pointer',
  Rule(rule: any, { AtRule }: any) {
    if (rule.__hoverDone || !rule.selector?.includes(':hover')) return
    for (let p = rule.parent; p; p = p.parent) {
      if (p.type === 'atrule' && (/hover:\s*hover/.test(p.params) || p.name.endsWith('keyframes'))) return
    }
    const selectors: string[] = rule.selectors
    const hover = selectors.filter((sel) => sel.includes(':hover'))
    const other = selectors.filter((sel) => !sel.includes(':hover'))
    const moved = rule.clone()
    moved.selectors = hover
    moved.__hoverDone = true
    const media = new AtRule({ name: 'media', params: '(hover: hover)' })
    media.append(moved)
    if (other.length) {
      rule.selectors = other
      rule.after(media)
    } else {
      rule.replaceWith(media)
    }
  },
})
hoverOnlyWithPointer.postcss = true

// Web mode swaps Tauri modules for browser-safe shims so the exact same app runs in any browser.
const TAURI_IN_THE_BROWSER = [
  ['@tauri-apps/api/core', 'core'],
  ['@tauri-apps/api/app', 'app'],
  ['@tauri-apps/api/window', 'window'],
  ['@tauri-apps/plugin-dialog', 'dialog'],
] as const

const version = JSON.parse(readFileSync(resolve('package.json'), 'utf8')).version as string

export default defineConfig(({ mode }) => {
  const web = mode === 'web' || mode === 'demo'
  return {
    plugins: [svelte()],
    clearScreen: false,
    css: { postcss: { plugins: [hoverOnlyWithPointer()] } },
    define: { __APP_VERSION__: JSON.stringify(version) },
    resolve: {
      alias: web
        ? TAURI_IN_THE_BROWSER.map(([module, file]) => ({
            find: new RegExp(`^${module.replace(/[/.]/g, '\\$&')}$`),
            replacement: resolve(`src/lib/backend/web/${file}.ts`),
          }))
        : [],
    },
    server: {
      // IPv4 loopback so `adb reverse` from an Android phone reaches the dev server reliably.
      host: '127.0.0.1',
      // Separate ports from Readahead (1420/1421) so both apps can run at the same time.
      port: web ? 1431 : 1430,
      strictPort: true,
      watch: { ignored: ['**/src-tauri/**'] },
    },
    // Fonts stay separate files: the Tauri CSP does not allow data: fonts.
    build: { target: 'es2022', assetsInlineLimit: 0, outDir: web ? 'dist-web' : 'dist' },
  }
})

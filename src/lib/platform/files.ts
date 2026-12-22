import { invoke } from '@tauri-apps/api/core'
import { save } from '@tauri-apps/plugin-dialog'
import { isWeb } from './platform'

/** Save text as a file the person picks (or a download in the browser). False when they cancel. */
export async function saveTextFile(name: string, text: string, kind: { name: string; extension: string; mime: string }) {
  if (isWeb) {
    const url = URL.createObjectURL(new Blob([text], { type: kind.mime }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    return true
  }
  const path = await save({ defaultPath: name, filters: [{ name: kind.name, extensions: [kind.extension] }] })
  if (!path) return false
  await invoke('export_backup', { path, json: text })
  return true
}

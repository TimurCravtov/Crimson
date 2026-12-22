import { todayIso } from '../cycle/dates'
import { cycleData, useStats } from '../cycle/store.svelte'
import { DEFAULT_PREFS, calendarEvents, partnerShare, type PartnerShare, type SharePrefs } from './share'

/** The link to a self-hosted Crimson server, kept on this device only. */
interface Connection {
  server: string
  ownerKey: string
  calendarToken: string
  partnerToken: string
}

interface ShareState {
  connection: Connection | null
  prefs: SharePrefs
  fileId: string
}

const KEY = 'crimson-sharing'

function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')
}

function load(): ShareState {
  let saved: Partial<ShareState> = {}
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    // Start fresh
  }
  return {
    connection: saved.connection ?? null,
    prefs: {
      calendar: { ...DEFAULT_PREFS.calendar, ...saved.prefs?.calendar },
      partner: { ...DEFAULT_PREFS.partner, ...saved.prefs?.partner },
    },
    fileId: saved.fileId ?? randomId(),
  }
}

export const sharing = $state<ShareState>(load())
export const sync = $state<{ updated: Date | null; error: string | null }>({ updated: null, error: null })

export function saveSharing() {
  try {
    localStorage.setItem(KEY, JSON.stringify(sharing))
  } catch {
    // Ignore storage quota issues
  }
}

class ServerError extends Error {}

async function call<T>(server: string, method: string, path: string, token: string, body?: string): Promise<T> {
  let res: Response
  try {
    res = await fetch(server + path, {
      method,
      body,
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ServerError('Could not reach the server')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ServerError(data?.error ?? `The server answered with an error (${res.status})`)
  return data as T
}

const LOCAL = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.+\.local$)/

/** Turn what was typed into an origin. Plain http is only accepted at home, where https is often missing. */
export function serverOrigin(typed: string): string {
  const text = typed.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    throw new ServerError('That does not look like an address')
  }
  if (url.protocol === 'http:' && !LOCAL.test(url.hostname)) throw new ServerError('Use an https:// address')
  return url.origin
}

export async function connect(typed: string, password: string) {
  const server = serverOrigin(typed)
  const keys = await call<Omit<Connection, 'server'>>(server, 'POST', '/api/spaces', password)
  sharing.connection = { server, ...keys }
  saveSharing()
}

/** Deletes everything this app put on the server, then forgets the server. */
export async function disconnect() {
  const c = sharing.connection
  if (!c) return
  await call(c.server, 'DELETE', '/api/space', c.ownerKey)
  forget()
}

export function forget() {
  sharing.connection = null
  sync.updated = null
  sync.error = null
  saveSharing()
}

export async function replaceLink(which: 'calendar' | 'partner') {
  const c = sharing.connection
  if (!c) return
  const { token } = await call<{ token: string }>(c.server, 'POST', `/api/space/links/${which}`, c.ownerKey)
  c[which === 'calendar' ? 'calendarToken' : 'partnerToken'] = token
  saveSharing()
}

/** Kill the link first: once that worked, nobody can look any more, whatever happens to the upload after it. */
export async function removePartner() {
  await replaceLink('partner')
  sharing.prefs.partner = { ...DEFAULT_PREFS.partner, name: sharing.prefs.partner.name }
  saveSharing()
  await upload()
}

export function currentShare() {
  const stats = useStats()
  return {
    events: calendarEvents(cycleData, stats, sharing.prefs.calendar),
    partner: partnerShare(cycleData, stats, sharing.prefs.partner, todayIso()),
  }
}

// Uploads run one after another, so an older one can never overwrite a newer one.
let queue: Promise<void> = Promise.resolve()

export function upload(): Promise<void> {
  queue = queue.then(async () => {
    const c = sharing.connection
    if (!c) return
    try {
      const { updated } = await call<{ updated: string }>(c.server, 'PUT', '/api/space', c.ownerKey, JSON.stringify(currentShare()))
      sync.updated = new Date(updated)
      sync.error = null
    } catch (e) {
      sync.error = (e as Error).message
    }
  })
  return queue
}

/** Partner links carry their token after the #, which browsers never send to a server or its logs. */
export const partnerLink = (c: Connection) => `${c.server}/#partner=${c.partnerToken}`
export const calendarLink = (c: Connection, name: string) => `${c.server}/cal/${c.calendarToken}/${name}.ics`

export function partnerTokenInUrl(): string | null {
  return /^#partner=([\w-]+)$/.exec(location.hash)?.[1] ?? null
}

export function loadPartner(token: string) {
  return call<{ updated: string; partner: PartnerShare | null }>(location.origin, 'GET', '/api/partner', token)
}

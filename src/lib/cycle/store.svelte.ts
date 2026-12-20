import { invoke } from '@tauri-apps/api/core'
import { isWeb } from '../platform/platform'
import { addDays, todayIso } from './dates'
import { computeCycleStats } from './predictions'
import {
  DEFAULT_CYCLE_SETTINGS,
  EMPTY_DATA,
  isPeriodFlow,
  type CrimsonData,
  type CycleSettings,
  type DayLog,
  type FlowLevel,
  type MoodId,
  type SymptomId,
} from './types'

const STORAGE_KEY = 'crimson-data-v1'

function sanitizeData(raw: unknown): CrimsonData {
  if (!raw || typeof raw !== 'object') {
    return { version: 1, logs: {}, settings: { ...DEFAULT_CYCLE_SETTINGS } }
  }
  const obj = raw as Partial<CrimsonData>
  const s = obj.settings ?? ({} as Partial<CycleSettings>)
  const settings: CycleSettings = {
    defaultCycleLength: clampInt(s.defaultCycleLength, 18, 45, DEFAULT_CYCLE_SETTINGS.defaultCycleLength),
    defaultPeriodLength: clampInt(s.defaultPeriodLength, 2, 12, DEFAULT_CYCLE_SETTINGS.defaultPeriodLength),
    lutealLength: clampInt(s.lutealLength, 10, 18, DEFAULT_CYCLE_SETTINGS.lutealLength),
    showFertileWindow: typeof s.showFertileWindow === 'boolean' ? s.showFertileWindow : true,
    weekStartsOn: s.weekStartsOn === 0 ? 0 : 1,
  }
  const logs: Record<string, DayLog> = {}
  if (obj.logs && typeof obj.logs === 'object') {
    for (const [date, entry] of Object.entries(obj.logs)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !entry || typeof entry !== 'object') continue
      const e = entry as Partial<DayLog>
      const flow: FlowLevel = ['none', 'spotting', 'light', 'medium', 'heavy'].includes(e.flow ?? '')
        ? (e.flow as FlowLevel)
        : 'none'
      const symptoms = Array.isArray(e.symptoms) ? (e.symptoms as SymptomId[]) : []
      const moods = Array.isArray(e.moods) ? (e.moods as MoodId[]) : []
      const note = typeof e.note === 'string' ? e.note : ''
      if (flow !== 'none' || symptoms.length > 0 || moods.length > 0 || note.trim()) {
        logs[date] = { date, flow, symptoms, moods, note }
      }
    }
  }
  return { version: 1, logs, settings }
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

function loadFromLocalStorage(): CrimsonData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(EMPTY_DATA)
    return sanitizeData(JSON.parse(raw))
  } catch {
    return structuredClone(EMPTY_DATA)
  }
}

export const cycleData = $state<CrimsonData>(loadFromLocalStorage())

let saveTimer: ReturnType<typeof setTimeout> | null = null

function persistNow() {
  const json = JSON.stringify(cycleData)
  try {
    localStorage.setItem(STORAGE_KEY, json)
  } catch {
    // Ignore storage quota issues
  }
  if (!isWeb) {
    invoke('save_data', { json }).catch(() => {
      // Fallback remains safely in localStorage
    })
  }
}

function schedulePersist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cycleData))
  } catch {
    // Ignore
  }
  if (isWeb) return
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    persistNow()
  }, 150)
}

/** Hydrate from Tauri's app_data_dir JSON file when available (first launch after reinstall/sync). */
export async function hydrateFromBackend() {
  if (isWeb) return
  try {
    const json = await invoke<string | null>('load_data')
    if (!json) {
      // Mirror existing localStorage data to disk
      if (Object.keys(cycleData.logs).length > 0) persistNow()
      return
    }
    const disk = sanitizeData(JSON.parse(json))
    if (Object.keys(disk.logs).length >= Object.keys(cycleData.logs).length) {
      cycleData.logs = disk.logs
      cycleData.settings = disk.settings
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cycleData))
    }
  } catch {
    // Stick with localStorage
  }
}

function ensureLog(date: string): DayLog {
  if (!cycleData.logs[date]) {
    cycleData.logs[date] = { date, flow: 'none', symptoms: [], moods: [], note: '' }
  }
  return cycleData.logs[date]
}

function cleanupLog(date: string) {
  const log = cycleData.logs[date]
  if (!log) return
  if (log.flow === 'none' && log.symptoms.length === 0 && log.moods.length === 0 && !log.note.trim()) {
    delete cycleData.logs[date]
  }
}

export function getLog(date: string): DayLog {
  return cycleData.logs[date] ?? { date, flow: 'none', symptoms: [], moods: [], note: '' }
}

export function setFlow(date: string, flow: FlowLevel) {
  if (flow === 'none' && !cycleData.logs[date]) return
  const log = ensureLog(date)
  log.flow = flow
  cleanupLog(date)
  schedulePersist()
}

export function toggleSymptom(date: string, symptom: SymptomId) {
  const log = ensureLog(date)
  const idx = log.symptoms.indexOf(symptom)
  if (idx >= 0) log.symptoms.splice(idx, 1)
  else log.symptoms.push(symptom)
  cleanupLog(date)
  schedulePersist()
}

export function toggleMood(date: string, mood: MoodId) {
  const log = ensureLog(date)
  const idx = log.moods.indexOf(mood)
  if (idx >= 0) log.moods.splice(idx, 1)
  else log.moods.push(mood)
  cleanupLog(date)
  schedulePersist()
}

export function setNote(date: string, note: string) {
  if (!note.trim() && !cycleData.logs[date]) return
  const log = ensureLog(date)
  log.note = note
  cleanupLog(date)
  schedulePersist()
}

export function clearDay(date: string) {
  if (cycleData.logs[date]) {
    delete cycleData.logs[date]
    schedulePersist()
  }
}

/** Quick toggle from Today: start a period today or toggle off today's period flow. */
export function togglePeriodToday() {
  const today = todayIso()
  const current = cycleData.logs[today]?.flow ?? 'none'
  if (isPeriodFlow(current)) {
    setFlow(today, 'none')
  } else {
    setFlow(today, 'medium')
  }
}

/** Quick multi-day helper: log a period starting on `startDate` for `length` days. */
export function logPeriodSpan(startDate: string, length = cycleData.settings.defaultPeriodLength) {
  for (let i = 0; i < length; i++) {
    const d = addDays(startDate, i)
    const flow: FlowLevel = i === 0 ? 'medium' : i === 1 ? 'heavy' : i >= length - 1 ? 'light' : 'medium'
    setFlow(d, flow)
  }
}

export function updateCycleSettings(patch: Partial<CycleSettings>) {
  cycleData.settings = { ...cycleData.settings, ...patch }
  schedulePersist()
}

export function exportJson(): string {
  return JSON.stringify(cycleData, null, 2)
}

export function importJson(text: string): { ok: true; days: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text)
    const clean = sanitizeData(parsed)
    cycleData.logs = clean.logs
    cycleData.settings = clean.settings
    persistNow()
    return { ok: true, days: Object.keys(clean.logs).length }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON file' }
  }
}

export function clearAllData() {
  cycleData.logs = {}
  cycleData.settings = { ...DEFAULT_CYCLE_SETTINGS }
  persistNow()
}

export function loadSampleData() {
  const today = todayIso()
  const starts = [
    addDays(today, -12),
    addDays(today, -40),
    addDays(today, -69),
    addDays(today, -96),
  ]
  const flows: FlowLevel[] = ['medium', 'heavy', 'medium', 'light', 'light']
  const next: Record<string, DayLog> = {}
  for (let c = 0; c < starts.length; c++) {
    const s = starts[c]
    for (let i = 0; i < 5; i++) {
      const date = addDays(s, i)
      next[date] = {
        date,
        flow: flows[i],
        symptoms: i === 0 ? ['cramps', 'fatigue'] : i === 1 ? ['cramps', 'bloating'] : i === 3 ? ['headache'] : [],
        moods: i === 0 ? ['sensitive'] : i === 1 ? ['low'] : i === 4 ? ['calm'] : [],
        note: i === 0 && c === 0 ? 'Started in the morning, warm tea helped.' : '',
      }
    }
    const pmsDate = addDays(s, -2)
    next[pmsDate] = {
      date: pmsDate,
      flow: 'none',
      symptoms: ['cravings', 'bloating'],
      moods: ['irritable'],
      note: '',
    }
  }
  cycleData.logs = next
  persistNow()
}

export function useStats() {
  return computeCycleStats(cycleData)
}

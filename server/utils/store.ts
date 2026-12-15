import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type {
  GoogleCalendarConfig,
  GoogleCalendarPublicConfig,
  GoogleSheetsAdminConfig,
  GoogleSheetsConfig,
  SiteContentData,
  StoreSchema,
  TrainingEvent,
} from '#shared/types/eduverse'
import { SEED_TRAINING_EVENTS } from '#shared/data/eduverseContent'
import { buildDefaultSiteContent } from '#shared/data/defaultSiteContent'

const STORE_PATH = path.resolve(process.cwd(), 'server', 'data', 'store.json')

export const DEFAULT_EDUVERSE_SPREADSHEET_ID = '1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA'
export const DEFAULT_EDUVERSE_SPREADSHEET_URL =
  'https://docs.google.com/spreadsheets/d/1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA/edit?usp=drivesdk'
export const DEFAULT_EDUVERSE_DRIVE_ROOT_URL =
  'https://drive.google.com/drive/folders/1nJ8N1oYCCs5iDNCyEYYL7xaIYzZecIe7'

let writeQueue: Promise<unknown> = Promise.resolve()

function buildDefaultGoogleSheetsConfig(): GoogleSheetsConfig {
  const config = useRuntimeConfig()
  const spreadsheetId = String(config.googleSheetsId || DEFAULT_EDUVERSE_SPREADSHEET_ID)
  const appsScriptUrl = String(config.googleSheetsAppsScriptUrl || '')
  const csvUrl = String(config.googleSheetsCsvUrl || '')
  const apiKey = String(config.googleSheetsApiKey || '')
  const mode: GoogleSheetsConfig['mode'] = appsScriptUrl
    ? 'apps-script'
    : apiKey
      ? 'api-key'
      : csvUrl
        ? 'csv-url'
        : 'apps-script'

  return {
    enabled: true,
    mode,
    spreadsheetId,
    spreadsheetName: 'Rekap Kegiatan & Arsip Eduverse 2026-2027',
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit?usp=drivesdk`,
    sheetName: String(config.googleSheetsTab || 'Rekap Detail Kegiatan'),
    rootDriveFolderUrl: DEFAULT_EDUVERSE_DRIVE_ROOT_URL,
    appsScriptUrl,
    csvUrl,
    apiKey,
    webhookSecret:
      String(config.googleSheetsWebhookSecret || '') ||
      `edv_${randomBytes(16).toString('hex')}`,
    syncStrategy: 'mirror-sheet',
    autoSyncMinutes: 30,
    lastSyncedAt: '2026-12-14T05:10:00.000Z',
    lastSyncStatus: 'success',
    lastSyncMessage:
      'Tersinkronisasi awal dari Google Spreadsheet Rekap Kegiatan & Arsip Eduverse 2026-2027 (26 kegiatan resmi SIAKPEL: 24 selesai, 2 terjadwal).',
    lastSyncCount: SEED_TRAINING_EVENTS.length,
  }
}

function buildDefaultStore(): StoreSchema {
  const config = useRuntimeConfig()
  const googleCalendar: GoogleCalendarConfig = {
    enabled: Boolean(config.googleCalendarId || config.googleCalendarIcsUrl),
    mode: config.googleCalendarApiKey ? 'api-key' : 'ics-url',
    calendarId: String(config.googleCalendarId || ''),
    apiKey: String(config.googleCalendarApiKey || ''),
    icsUrl: String(config.googleCalendarIcsUrl || ''),
    defaultCategory: 'Training',
    autoSyncMinutes: 60,
    lastSyncedAt: null,
    lastSyncStatus: 'idle',
    lastSyncMessage: 'Belum terhubung ke Google Calendar eksternal.',
    lastSyncCount: 0,
  }

  return {
    version: 3,
    events: structuredClone(SEED_TRAINING_EVENTS),
    registrations: [],
    googleCalendar,
    googleSheets: buildDefaultGoogleSheetsConfig(),
    cms: buildDefaultSiteContent(),
  }
}

function mergeCmsWithDefaults(incoming?: Partial<SiteContentData>): SiteContentData {
  const def = buildDefaultSiteContent()
  if (!incoming) return def
  return {
    siteInfo: { ...def.siteInfo, ...(incoming.siteInfo || {}) },
    hero: { ...def.hero, ...(incoming.hero || {}) },
    about: { ...def.about, ...(incoming.about || {}) },
    programs: Array.isArray(incoming.programs) ? incoming.programs : def.programs,
    board: Array.isArray(incoming.board) ? incoming.board : def.board,
    whyChoose: { ...def.whyChoose, ...(incoming.whyChoose || {}) },
    faqs: Array.isArray(incoming.faqs) ? incoming.faqs : def.faqs,
    news: Array.isArray(incoming.news) ? incoming.news : def.news,
    paymentMethods: Array.isArray(incoming.paymentMethods) ? incoming.paymentMethods : def.paymentMethods,
    corporateCta: { ...def.corporateCta, ...(incoming.corporateCta || {}) },
    legal: { ...def.legal, ...(incoming.legal || {}) },
    updatedAt: incoming.updatedAt || def.updatedAt,
  }
}

async function ensureStoreFile(): Promise<StoreSchema> {
  try {
    const raw = await readFile(STORE_PATH, 'utf8')
    const parsed = JSON.parse(raw) as Partial<StoreSchema>
    const defaults = buildDefaultStore()
    const merged: StoreSchema = {
      version: 3,
      events: Array.isArray(parsed.events) ? parsed.events : defaults.events,
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      googleCalendar: {
        ...defaults.googleCalendar,
        ...(parsed.googleCalendar || {}),
      },
      googleSheets: {
        ...defaults.googleSheets,
        ...(parsed.googleSheets || {}),
      },
      cms: mergeCmsWithDefaults(parsed.cms),
    }
    if (!parsed.cms || !parsed.googleSheets || (parsed.version || 1) < 3) {
      await persistStore(merged)
    }
    return merged
  } catch {
    const seeded = buildDefaultStore()
    await persistStore(seeded)
    return seeded
  }
}

async function persistStore(data: StoreSchema): Promise<void> {
  await mkdir(path.dirname(STORE_PATH), { recursive: true })
  const tmpPath = `${STORE_PATH}.${Date.now()}.tmp`
  await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8')
  await rename(tmpPath, STORE_PATH)
}

export async function readStore(): Promise<StoreSchema> {
  return ensureStoreFile()
}

export async function updateStore<T>(
  mutator: (store: StoreSchema) => T | Promise<T>,
): Promise<T> {
  const task = writeQueue.then(async () => {
    const store = await ensureStoreFile()
    const result = await mutator(store)
    await persistStore(store)
    return result
  })
  writeQueue = task.then(
    () => undefined,
    () => undefined,
  )
  return task
}

/**
 * Strips private/admin-only metadata (such as internal Google Drive archive links)
 * before sending event payloads to public endpoints.
 */
export function sanitizeEventForPublic(ev: TrainingEvent): TrainingEvent {
  const { driveFolderUrl: _privateDrive, ...publicEv } = ev
  return publicEv
}

export function toPublicGoogleConfig(cfg: GoogleCalendarConfig): GoogleCalendarPublicConfig {
  return {
    enabled: cfg.enabled,
    mode: cfg.mode,
    calendarId: cfg.calendarId,
    hasApiKey: Boolean(cfg.apiKey && cfg.apiKey.trim().length > 0),
    icsUrl: cfg.icsUrl,
    defaultCategory: cfg.defaultCategory,
    autoSyncMinutes: cfg.autoSyncMinutes,
    lastSyncedAt: cfg.lastSyncedAt,
    lastSyncStatus: cfg.lastSyncStatus,
    lastSyncMessage: cfg.lastSyncMessage,
    lastSyncCount: cfg.lastSyncCount,
  }
}

export function toAdminGoogleSheetsConfig(cfg: GoogleSheetsConfig): GoogleSheetsAdminConfig {
  return {
    enabled: cfg.enabled,
    mode: cfg.mode,
    spreadsheetId: cfg.spreadsheetId,
    spreadsheetName: cfg.spreadsheetName,
    spreadsheetUrl: cfg.spreadsheetUrl,
    sheetName: cfg.sheetName,
    rootDriveFolderUrl: cfg.rootDriveFolderUrl,
    appsScriptUrl: cfg.appsScriptUrl,
    csvUrl: cfg.csvUrl,
    hasApiKey: Boolean(cfg.apiKey && cfg.apiKey.trim().length > 0),
    webhookSecret: cfg.webhookSecret,
    syncStrategy: cfg.syncStrategy,
    autoSyncMinutes: cfg.autoSyncMinutes,
    lastSyncedAt: cfg.lastSyncedAt,
    lastSyncStatus: cfg.lastSyncStatus,
    lastSyncMessage: cfg.lastSyncMessage,
    lastSyncCount: cfg.lastSyncCount,
  }
}

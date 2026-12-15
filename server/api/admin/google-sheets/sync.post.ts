import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import {
  extractSpreadsheetId,
  fetchEventsFromGoogleSheets,
  syncSheetEventsIntoStore,
} from '../../../utils/googleSheets'
import { readStore, toAdminGoogleSheetsConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event).catch(() => ({}))) as {
    dryRun?: boolean
    replaceAll?: boolean
    mode?: 'apps-script' | 'csv-url' | 'api-key'
    spreadsheetId?: string
    sheetName?: string
    appsScriptUrl?: string
    csvUrl?: string
    apiKey?: string
    syncStrategy?: 'mirror-sheet' | 'merge'
  }

  const snapshot = await readStore()
  const effectiveCfg = {
    ...snapshot.googleSheets,
    mode: body.mode || snapshot.googleSheets.mode,
    spreadsheetId:
      typeof body.spreadsheetId === 'string' && body.spreadsheetId.trim()
        ? extractSpreadsheetId(body.spreadsheetId)
        : snapshot.googleSheets.spreadsheetId,
    sheetName:
      typeof body.sheetName === 'string' && body.sheetName.trim()
        ? body.sheetName.trim()
        : snapshot.googleSheets.sheetName,
    appsScriptUrl:
      typeof body.appsScriptUrl === 'string' ? body.appsScriptUrl : snapshot.googleSheets.appsScriptUrl,
    csvUrl: typeof body.csvUrl === 'string' ? body.csvUrl : snapshot.googleSheets.csvUrl,
    apiKey:
      typeof body.apiKey === 'string' && body.apiKey.trim()
        ? body.apiKey.trim()
        : snapshot.googleSheets.apiKey,
    syncStrategy: body.syncStrategy || snapshot.googleSheets.syncStrategy,
  }

  try {
    const { sourceLabel, events } = await fetchEventsFromGoogleSheets(effectiveCfg)

    if (events.length === 0) {
      throw new Error(
        `Tidak ada baris kegiatan valid ditemukan pada tab "${effectiveCfg.sheetName}". Pastikan header kolom "Nama Kegiatan / Event" dan "Tgl Mulai" tersedia.`,
      )
    }

    if (body.dryRun) {
      return {
        success: true,
        dryRun: true,
        sourceLabel,
        foundCount: events.length,
        completedCount: events.filter(e => e.status === 'completed').length,
        upcomingCount: events.filter(e => e.status === 'scheduled' || e.status === 'in-progress' || e.status === 'planned').length,
        preview: events.slice(0, 15).map(e => ({
          kodeRekap: e.kodeRekap,
          title: e.title,
          startDate: e.startDate,
          endDate: e.endDate,
          category: e.category,
          status: e.status,
          partner: e.partner,
        })),
      }
    }

    const result = await updateStore((store) => {
      const merged = syncSheetEventsIntoStore(store, events, {
        strategy: effectiveCfg.syncStrategy,
        replaceAll: Boolean(body.replaceAll),
      })
      store.googleSheets.enabled = true
      store.googleSheets.lastSyncedAt = new Date().toISOString()
      store.googleSheets.lastSyncStatus = 'success'
      store.googleSheets.lastSyncCount = merged.total
      store.googleSheets.lastSyncMessage = `Tersinkronisasi dari "${sourceLabel}": ${merged.total} kegiatan (${merged.added} baru, ${merged.updated} diperbarui, ${merged.removed} dihapus).`
      return {
        merged,
        config: toAdminGoogleSheetsConfig(store.googleSheets),
      }
    })

    return {
      success: true,
      dryRun: false,
      sourceLabel,
      ...result.merged,
      config: result.config,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menarik data dari Google Sheets.'
    if (!body.dryRun) {
      await updateStore((store) => {
        store.googleSheets.lastSyncStatus = 'error'
        store.googleSheets.lastSyncMessage = message
      })
    }
    throw createError({
      statusCode: 400,
      statusMessage: message,
    })
  }
})

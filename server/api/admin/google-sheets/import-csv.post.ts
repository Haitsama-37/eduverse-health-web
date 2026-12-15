import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import {
  parseCsvTextToSheetEvents,
  syncSheetEventsIntoStore,
} from '../../../utils/googleSheets'
import { toAdminGoogleSheetsConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event).catch(() => ({}))) as {
    csvText?: string
    replaceAll?: boolean
    strategy?: 'mirror-sheet' | 'merge'
  }

  if (!body.csvText || !body.csvText.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Konten CSV dari tab Rekap Detail Kegiatan tidak boleh kosong.',
    })
  }

  let parsed
  try {
    parsed = parseCsvTextToSheetEvents(body.csvText)
  } catch (err) {
    throw createError({
      statusCode: 400,
      statusMessage: err instanceof Error ? err.message : 'Format CSV tidak valid.',
    })
  }

  if (parsed.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tidak ada baris kegiatan valid yang terdeteksi pada file CSV tersebut.',
    })
  }

  const result = await updateStore((store) => {
    const merged = syncSheetEventsIntoStore(store, parsed, {
      strategy: body.strategy || store.googleSheets.syncStrategy,
      replaceAll: Boolean(body.replaceAll),
    })
    store.googleSheets.lastSyncedAt = new Date().toISOString()
    store.googleSheets.lastSyncStatus = 'success'
    store.googleSheets.lastSyncCount = merged.total
    store.googleSheets.lastSyncMessage = `Import CSV Spreadsheet berhasil: ${merged.total} kegiatan (${merged.added} baru, ${merged.updated} diperbarui, ${merged.removed} dihapus).`
    return {
      merged,
      config: toAdminGoogleSheetsConfig(store.googleSheets),
    }
  })

  return {
    success: true,
    ...result.merged,
    config: result.config,
  }
})

import { createError, defineEventHandler, getHeader, getQuery, readBody } from 'h3'
import {
  parseMatrixToSheetEvents,
  parseObjectsToSheetEvents,
  syncSheetEventsIntoStore,
  verifyWebhookSecret,
} from '../../utils/googleSheets'
import { readStore, updateStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const storeSnapshot = await readStore()
  const body = (await readBody(event).catch(() => ({}))) as {
    secret?: string
    spreadsheetId?: string
    spreadsheetName?: string
    sheetName?: string
    strategy?: 'mirror-sheet' | 'merge'
    replaceAll?: boolean
    values?: string[][]
    rows?: Array<Record<string, unknown>>
  }

  const query = getQuery(event)
  const providedSecret =
    getHeader(event, 'x-eduverse-sync-secret') ||
    (typeof query.secret === 'string' ? query.secret : '') ||
    (typeof body.secret === 'string' ? body.secret : '')

  if (!verifyWebhookSecret(providedSecret, storeSnapshot.googleSheets.webhookSecret)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized: Sync secret Google Sheets tidak valid.',
    })
  }

  const parsedEvents = Array.isArray(body.values)
    ? parseMatrixToSheetEvents(body.values)
    : Array.isArray(body.rows)
      ? parseObjectsToSheetEvents(body.rows)
      : []

  if (parsedEvents.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Payload webhook tidak mengandung baris kegiatan valid.',
    })
  }

  const result = await updateStore((store) => {
    const merged = syncSheetEventsIntoStore(store, parsedEvents, {
      strategy: body.strategy || store.googleSheets.syncStrategy || 'mirror-sheet',
      replaceAll: Boolean(body.replaceAll),
    })
    if (body.spreadsheetId) store.googleSheets.spreadsheetId = String(body.spreadsheetId)
    if (body.spreadsheetName) store.googleSheets.spreadsheetName = String(body.spreadsheetName)
    if (body.sheetName) store.googleSheets.sheetName = String(body.sheetName)
    store.googleSheets.enabled = true
    store.googleSheets.lastSyncedAt = new Date().toISOString()
    store.googleSheets.lastSyncStatus = 'success'
    store.googleSheets.lastSyncCount = merged.total
    store.googleSheets.lastSyncMessage = `Push real-time dari Google Sheets (${store.googleSheets.sheetName}): ${merged.total} kegiatan (${merged.added} baru, ${merged.updated} diperbarui, ${merged.removed} dihapus).`
    return merged
  })

  return {
    success: true,
    ...result,
    syncedAt: new Date().toISOString(),
  }
})

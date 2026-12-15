import { randomBytes } from 'node:crypto'
import { createError, defineEventHandler, readBody } from 'h3'
import { googleSheetsConfigInputSchema } from '#shared/schemas/validation'
import { requireAdmin } from '../../../utils/auth'
import { extractSpreadsheetId } from '../../../utils/googleSheets'
import { toAdminGoogleSheetsConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const parsed = googleSheetsConfigInputSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Konfigurasi Google Sheets tidak valid.',
    })
  }

  const data = parsed.data
  const cleanId = extractSpreadsheetId(data.spreadsheetId || data.spreadsheetUrl)

  const saved = await updateStore((store) => {
    store.googleSheets.enabled = data.enabled
    store.googleSheets.mode = data.mode
    store.googleSheets.spreadsheetId = cleanId || store.googleSheets.spreadsheetId
    store.googleSheets.spreadsheetName = data.spreadsheetName || store.googleSheets.spreadsheetName
    store.googleSheets.spreadsheetUrl =
      data.spreadsheetUrl ||
      (cleanId ? `https://docs.google.com/spreadsheets/d/${cleanId}/edit?usp=drivesdk` : store.googleSheets.spreadsheetUrl)
    store.googleSheets.sheetName = data.sheetName || 'Rekap Detail Kegiatan'
    if (data.rootDriveFolderUrl) {
      store.googleSheets.rootDriveFolderUrl = data.rootDriveFolderUrl
    }
    store.googleSheets.appsScriptUrl = data.appsScriptUrl
    store.googleSheets.csvUrl = data.csvUrl
    store.googleSheets.syncStrategy = data.syncStrategy
    store.googleSheets.autoSyncMinutes = data.autoSyncMinutes

    if (data.apiKey === '__CLEAR__') {
      store.googleSheets.apiKey = ''
    } else if (typeof data.apiKey === 'string' && data.apiKey.trim().length > 0) {
      store.googleSheets.apiKey = data.apiKey.trim()
    }

    if (data.regenerateWebhookSecret) {
      store.googleSheets.webhookSecret = `edv_${randomBytes(16).toString('hex')}`
    }

    return toAdminGoogleSheetsConfig(store.googleSheets)
  })

  return { success: true, config: saved }
})

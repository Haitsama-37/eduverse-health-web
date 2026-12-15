import { createError, defineEventHandler, readBody } from 'h3'
import { googleCalendarConfigInputSchema } from '#shared/schemas/validation'
import { requireAdmin } from '../../../utils/auth'
import { toPublicGoogleConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)
  const parsed = googleCalendarConfigInputSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Konfigurasi Google Calendar tidak valid.',
    })
  }

  const data = parsed.data
  const saved = await updateStore((store) => {
    store.googleCalendar.enabled = data.enabled
    store.googleCalendar.mode = data.mode
    store.googleCalendar.calendarId = data.calendarId
    store.googleCalendar.icsUrl = data.icsUrl
    store.googleCalendar.defaultCategory = data.defaultCategory
    store.googleCalendar.autoSyncMinutes = data.autoSyncMinutes
    // Preserve existing apiKey if omitted/empty unless explicitly cleared with "__CLEAR__"
    if (data.apiKey === '__CLEAR__') {
      store.googleCalendar.apiKey = ''
    } else if (typeof data.apiKey === 'string' && data.apiKey.trim().length > 0) {
      store.googleCalendar.apiKey = data.apiKey.trim()
    }
    return toPublicGoogleConfig(store.googleCalendar)
  })

  return { success: true, config: saved }
})

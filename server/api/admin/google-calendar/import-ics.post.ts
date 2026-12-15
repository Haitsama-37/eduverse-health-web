import { createError, defineEventHandler, readBody } from 'h3'
import type { TrainingCategory } from '#shared/types/eduverse'
import { requireAdmin } from '../../../utils/auth'
import { mergeExternalEventsIntoStore } from '../../../utils/googleCalendar'
import { parseIcsToEvents } from '../../../utils/ics'
import { toPublicGoogleConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event)) as { icsText?: string; defaultCategory?: TrainingCategory }
  const icsText = body?.icsText?.trim() || ''

  if (!icsText || !icsText.includes('BEGIN:VCALENDAR')) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Konten file .ics tidak valid (harus diawali BEGIN:VCALENDAR).',
    })
  }

  const parsedEvents = parseIcsToEvents(icsText, body.defaultCategory || 'Training')
  if (parsedEvents.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tidak ditemukan event (VEVENT) pada file .ics tersebut.',
    })
  }

  const result = await updateStore((store) => {
    const merged = mergeExternalEventsIntoStore(store, parsedEvents, 'ics-import')
    store.googleCalendar.lastSyncedAt = new Date().toISOString()
    store.googleCalendar.lastSyncStatus = 'success'
    store.googleCalendar.lastSyncCount = merged.total
    store.googleCalendar.lastSyncMessage = `Import .ics berhasil: ${merged.added} event baru, ${merged.updated} diperbarui.`
    return {
      merged,
      config: toPublicGoogleConfig(store.googleCalendar),
    }
  })

  return {
    success: true,
    ...result.merged,
    config: result.config,
  }
})

import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import {
  fetchEventsFromGoogleCalendar,
  mergeExternalEventsIntoStore,
} from '../../../utils/googleCalendar'
import { readStore, toPublicGoogleConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event).catch(() => ({}))) as {
    dryRun?: boolean
    mode?: 'ics-url' | 'api-key'
    calendarId?: string
    apiKey?: string
    icsUrl?: string
  }

  const storeSnapshot = await readStore()
  const effectiveCfg = {
    ...storeSnapshot.googleCalendar,
    mode: body.mode || storeSnapshot.googleCalendar.mode,
    calendarId: typeof body.calendarId === 'string' ? body.calendarId : storeSnapshot.googleCalendar.calendarId,
    icsUrl: typeof body.icsUrl === 'string' ? body.icsUrl : storeSnapshot.googleCalendar.icsUrl,
    apiKey:
      typeof body.apiKey === 'string' && body.apiKey.trim()
        ? body.apiKey.trim()
        : storeSnapshot.googleCalendar.apiKey,
  }

  try {
    const { calendarName, events } = await fetchEventsFromGoogleCalendar(effectiveCfg)

    if (body.dryRun) {
      return {
        success: true,
        dryRun: true,
        calendarName,
        foundCount: events.length,
        preview: events.slice(0, 12),
      }
    }

    const result = await updateStore((store) => {
      const merged = mergeExternalEventsIntoStore(store, events, 'google-calendar')
      store.googleCalendar.enabled = true
      store.googleCalendar.lastSyncedAt = new Date().toISOString()
      store.googleCalendar.lastSyncStatus = 'success'
      store.googleCalendar.lastSyncCount = merged.total
      store.googleCalendar.lastSyncMessage = `Tersinkronisasi dengan "${calendarName}": ${merged.added} event baru, ${merged.updated} diperbarui.`
      return {
        merged,
        config: toPublicGoogleConfig(store.googleCalendar),
      }
    })

    return {
      success: true,
      dryRun: false,
      calendarName,
      ...result.merged,
      config: result.config,
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal terhubung ke Google Calendar.'
    if (!body.dryRun) {
      await updateStore((store) => {
        store.googleCalendar.lastSyncStatus = 'error'
        store.googleCalendar.lastSyncMessage = message
      })
    }
    throw createError({
      statusCode: 400,
      statusMessage: message,
    })
  }
})

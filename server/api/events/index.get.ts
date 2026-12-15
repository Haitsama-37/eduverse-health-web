import { defineEventHandler, getQuery } from 'h3'
import { maybeAutoSyncGoogleSheets } from '../../utils/googleSheets'
import { attachLiveSeatMetrics, expireStaleRegistrations } from '../../utils/registrations'
import { readStore, sanitizeEventForPublic, updateStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  maybeAutoSyncGoogleSheets()

  // Lazy auto-expire only writes to disk if any stale pending_payment exists
  let store = await readStore()
  const nowMs = Date.now()
  const hasStale = store.registrations.some(
    r => r.status === 'pending_payment' && r.expiresAt && Date.parse(r.expiresAt) < nowMs,
  )
  if (hasStale) {
    store = await updateStore((s) => {
      expireStaleRegistrations(s)
      return s
    })
  }

  let events = store.events
    .filter(ev => ev.published)
    .map(ev => sanitizeEventForPublic(attachLiveSeatMetrics(ev, store)))

  if (query.category && typeof query.category === 'string' && query.category !== 'all') {
    events = events.filter(ev => ev.category === query.category)
  }

  if (query.status && typeof query.status === 'string' && query.status !== 'all') {
    events = events.filter(ev => ev.status === query.status)
  }

  if (query.format && typeof query.format === 'string' && query.format !== 'all') {
    events = events.filter(ev => ev.format === query.format)
  }

  if (query.year && typeof query.year === 'string') {
    events = events.filter(ev => ev.startDate.startsWith(query.year as string))
  }

  if (query.month && typeof query.month === 'string') {
    const mm = query.month.padStart(2, '0')
    events = events.filter(ev => ev.startDate.slice(5, 7) === mm || ev.endDate.slice(5, 7) === mm)
  }

  if (query.featured === 'true') {
    events = events.filter(ev => ev.featured)
  }

  if (query.q && typeof query.q === 'string' && query.q.trim()) {
    const term = query.q.trim().toLowerCase()
    events = events.filter(ev =>
      `${ev.title} ${ev.category} ${ev.partner} ${ev.location} ${ev.summary} ${ev.kodeRekap || ''} ${ev.regNumber || ''}`
        .toLowerCase()
        .includes(term),
    )
  }

  events.sort((a, b) => a.startDate.localeCompare(b.startDate))

  return {
    events,
    total: events.length,
    googleSync: {
      connected: store.googleCalendar.enabled && Boolean(store.googleCalendar.icsUrl || store.googleCalendar.calendarId),
      lastSyncedAt: store.googleCalendar.lastSyncedAt,
    },
    googleSheetsSync: {
      connected: store.googleSheets.enabled && Boolean(store.googleSheets.spreadsheetId),
      livePullActive: Boolean(
        (store.googleSheets.mode === 'apps-script' && store.googleSheets.appsScriptUrl) ||
        (store.googleSheets.mode === 'csv-url' && store.googleSheets.csvUrl) ||
        (store.googleSheets.mode === 'api-key' && store.googleSheets.apiKey),
      ),
      spreadsheetName: store.googleSheets.spreadsheetName,
      lastSyncedAt: store.googleSheets.lastSyncedAt,
      syncedCount: store.events.filter(e => e.published && e.source === 'google-sheets').length,
    },
  }
})

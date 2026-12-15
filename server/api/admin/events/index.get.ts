import { defineEventHandler } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { attachLiveSeatMetrics, expireStaleRegistrations } from '../../../utils/registrations'
import { readStore, toAdminGoogleSheetsConfig, toPublicGoogleConfig, updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  let store = await readStore()
  const nowMs = Date.now()
  if (store.registrations.some(r => r.status === 'pending_payment' && r.expiresAt && Date.parse(r.expiresAt) < nowMs)) {
    store = await updateStore((s) => {
      expireStaleRegistrations(s)
      return s
    })
  }
  const events = [...store.events]
    .map(ev => attachLiveSeatMetrics(ev, store))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))

  const stats = {
    total: events.length,
    published: events.filter(e => e.published).length,
    scheduled: events.filter(e => e.status === 'scheduled' || e.status === 'in-progress').length,
    completed: events.filter(e => e.status === 'completed').length,
    sheetsSynced: events.filter(e => e.source === 'google-sheets').length,
    googleSynced: events.filter(e => e.source === 'google-calendar' || e.source === 'ics-import').length,
    registrations: store.registrations.length,
    pendingRegistrations: store.registrations.filter(r =>
      ['pending', 'pending_payment', 'pending_verification', 'pending_b2b_review'].includes(r.status),
    ).length,
  }

  return {
    events,
    stats,
    googleCalendar: toPublicGoogleConfig(store.googleCalendar),
    googleSheets: toAdminGoogleSheetsConfig(store.googleSheets),
  }
})

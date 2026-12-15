import { defineEventHandler, getQuery, setHeader } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { buildLmsMultiEnrollCsv, expireStaleRegistrations } from '../../../utils/registrations'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const query = getQuery(event)
  const eventId = typeof query.eventId === 'string' && query.eventId !== 'all' ? query.eventId : undefined

  const { csv, filename } = await updateStore((store) => {
    expireStaleRegistrations(store)
    const linkedEvent = eventId ? store.events.find(e => e.id === eventId) : undefined
    const built = buildLmsMultiEnrollCsv(store.registrations, {
      eventId,
      quotaLimit: linkedEvent?.quota,
    })
    const safeTag = linkedEvent?.kodeRekap || 'semua-event'
    return {
      csv: built.csv,
      filename: `multi-enroll-lms-plataran-sehat-${safeTag.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`,
    }
  })

  setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="${filename}"`)
  return csv
})

import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { z } from 'zod'
import { registrationStatusSchema } from '#shared/schemas/validation'
import { requireAdmin } from '../../../utils/auth'
import {
  computeEventSeatMetrics,
  expireStaleRegistrations,
  syncEventSeatCounts,
} from '../../../utils/registrations'
import { updateStore } from '../../../utils/store'

const patchSchema = z.object({
  status: registrationStatusSchema.optional(),
  action: z
    .enum(['verify-paid', 'reject-proof', 'mark-enrolled-lms', 'promote-waitlist'])
    .optional(),
  rejectionReason: z.string().trim().max(400).optional(),
})

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({ statusCode: 400, statusMessage: 'Permintaan pembaruan pendaftaran tidak valid.' })
  }

  const nowIso = new Date().toISOString()

  const updated = await updateStore((store) => {
    expireStaleRegistrations(store)
    const item = store.registrations.find(r => r.id === id)
    if (!item) return null

    if (parsed.data.action === 'verify-paid') {
      item.status = 'confirmed'
      item.verifiedAt = nowIso
      item.rejectionReason = undefined
      item.expiresAt = undefined
    } else if (parsed.data.action === 'reject-proof') {
      item.status = 'pending_payment'
      item.rejectionReason =
        parsed.data.rejectionReason || 'Bukti transfer tidak terbaca/tidak sesuai. Mohon unggah ulang bukti transfer yang valid.'
      // Extend payment grace period by 12 hours after rejection
      item.expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString()
    } else if (parsed.data.action === 'mark-enrolled-lms') {
      item.status = 'enrolled_lms'
      item.enrolledLmsAt = nowIso
      if (!item.verifiedAt) item.verifiedAt = nowIso
    } else if (parsed.data.action === 'promote-waitlist') {
      const linkedEvent = item.eventId ? store.events.find(e => e.id === item.eventId) : undefined
      if (linkedEvent) {
        const metrics = computeEventSeatMetrics(store, linkedEvent)
        if (metrics.remainingSeats < item.participantsCount) {
          throw createError({
            statusCode: 400,
            statusMessage: `Sisa kuota (${metrics.remainingSeats}) tidak cukup untuk mempromosikan ${item.participantsCount} peserta.`,
          })
        }
      }
      if ((item.totalAmount || 0) <= 0) {
        item.status = 'confirmed'
        item.track = 'free'
        item.verifiedAt = nowIso
      } else {
        item.status = 'pending_payment'
        item.track = 'paid_b2c'
        item.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      }
    } else if (parsed.data.status) {
      item.status = parsed.data.status
      if (parsed.data.status === 'confirmed' && !item.verifiedAt) {
        item.verifiedAt = nowIso
        item.rejectionReason = undefined
      }
      if (parsed.data.status === 'enrolled_lms') {
        item.enrolledLmsAt = nowIso
        if (!item.verifiedAt) item.verifiedAt = nowIso
      }
      if (parsed.data.rejectionReason !== undefined) {
        item.rejectionReason = parsed.data.rejectionReason || undefined
      }
    }

    item.updatedAt = nowIso
    syncEventSeatCounts(store)
    return item
  })

  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Data pendaftaran tidak ditemukan.' })
  }

  return { success: true, registration: updated }
})

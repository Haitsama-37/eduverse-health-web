import { defineEventHandler } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { expireStaleRegistrations } from '../../../utils/registrations'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const data = await updateStore((store) => {
    expireStaleRegistrations(store)
    const regs = store.registrations
    return {
      registrations: regs,
      total: regs.length,
      summary: {
        pendingPayment: regs.filter(r => r.status === 'pending_payment' || r.status === 'pending').length,
        pendingVerification: regs.filter(r => r.status === 'pending_verification').length,
        pendingB2b: regs.filter(r => r.status === 'pending_b2b_review').length,
        confirmed: regs.filter(r => r.status === 'confirmed').length,
        enrolledLms: regs.filter(r => r.status === 'enrolled_lms' || r.status === 'completed').length,
        waitlisted: regs.filter(r => r.status === 'waitlisted').length,
        expiredOrCancelled: regs.filter(r => ['expired', 'cancelled', 'refunded'].includes(r.status)).length,
      },
    }
  })

  return data
})

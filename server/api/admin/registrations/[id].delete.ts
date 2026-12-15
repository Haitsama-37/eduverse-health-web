import { createError, defineEventHandler, getRouterParam } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { syncEventSeatCounts } from '../../../utils/registrations'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const removed = await updateStore((store) => {
    const before = store.registrations.length
    store.registrations = store.registrations.filter(r => r.id !== id)
    const didRemove = store.registrations.length < before
    if (didRemove) syncEventSeatCounts(store)
    return didRemove
  })

  if (!removed) {
    throw createError({ statusCode: 404, statusMessage: 'Data pendaftaran tidak ditemukan.' })
  }
  return { success: true }
})

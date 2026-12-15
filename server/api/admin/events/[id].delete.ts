import { createError, defineEventHandler, getRouterParam } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const removed = await updateStore((store) => {
    const before = store.events.length
    store.events = store.events.filter(e => e.id !== id)
    return store.events.length < before
  })

  if (!removed) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }

  return { success: true }
})

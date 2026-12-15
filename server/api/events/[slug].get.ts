import { createError, defineEventHandler, getRouterParam } from 'h3'
import { attachLiveSeatMetrics } from '../../utils/registrations'
import { readStore, sanitizeEventForPublic } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')
  const store = await readStore()
  const found = store.events.find(e => e.published && (e.slug === slug || e.id === slug))
  if (!found) {
    throw createError({ statusCode: 404, statusMessage: 'Event pelatihan tidak ditemukan.' })
  }
  return { event: sanitizeEventForPublic(attachLiveSeatMetrics(found, store)) }
})

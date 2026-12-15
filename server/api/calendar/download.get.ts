import { createError, defineEventHandler, getQuery, getRequestURL, setHeader } from 'h3'
import { generateIcsCalendar } from '../../utils/ics'
import { readStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const rawId = typeof query.id === 'string' ? query.id.replace(/\.ics$/i, '').trim() : ''
  if (!rawId) {
    throw createError({ statusCode: 400, statusMessage: 'Parameter id event wajib disertakan.' })
  }

  const store = await readStore()
  const found = store.events.find(e => e.id === rawId || e.slug === rawId)
  if (!found) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }

  const config = useRuntimeConfig()
  const reqUrl = getRequestURL(event)
  const siteUrl = config.public.siteUrl || `${reqUrl.protocol}//${reqUrl.host}`

  const icsContent = generateIcsCalendar([found], found.title, siteUrl)
  setHeader(event, 'Content-Type', 'text/calendar; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="${found.slug || found.id}.ics"`)
  return icsContent
})

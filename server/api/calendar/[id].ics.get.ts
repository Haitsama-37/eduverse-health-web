import { createError, defineEventHandler, getRequestURL, getRouterParam, setHeader } from 'h3'
import { generateIcsCalendar } from '../../utils/ics'
import { readStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const rawParam = getRouterParam(event, 'id') || ''
  const id = rawParam.replace(/\.ics$/i, '')
  const store = await readStore()
  const found = store.events.find(e => e.id === id || e.slug === id)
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

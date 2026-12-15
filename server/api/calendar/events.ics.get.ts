import { defineEventHandler, getQuery, getRequestURL, setHeader } from 'h3'
import { generateIcsCalendar } from '../../utils/ics'
import { readStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const store = await readStore()
  const config = useRuntimeConfig()
  const reqUrl = getRequestURL(event)
  const siteUrl = config.public.siteUrl || `${reqUrl.protocol}//${reqUrl.host}`

  let events = store.events.filter(e => e.published && e.status !== 'cancelled')
  if (query.category && typeof query.category === 'string' && query.category !== 'all') {
    events = events.filter(e => e.category === query.category)
  }

  const icsContent = generateIcsCalendar(
    events,
    'Eduverse Health — Jadwal Pelatihan Resmi',
    siteUrl,
  )

  setHeader(event, 'Content-Type', 'text/calendar; charset=utf-8')
  setHeader(event, 'Content-Disposition', 'inline; filename="eduverse-health-training-calendar.ics"')
  setHeader(event, 'Cache-Control', 'no-cache, must-revalidate')
  return icsContent
})

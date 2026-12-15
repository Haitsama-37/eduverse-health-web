import { defineEventHandler, getRequestURL } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { readStore, toPublicGoogleConfig } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const store = await readStore()
  const reqUrl = getRequestURL(event)
  const config = useRuntimeConfig()
  const baseUrl = (config.public.siteUrl || `${reqUrl.protocol}//${reqUrl.host}`).replace(/\/$/, '')

  return {
    config: toPublicGoogleConfig(store.googleCalendar),
    feedUrl: `${baseUrl}/api/calendar/events.ics`,
    localFeedUrl: `${reqUrl.protocol}//${reqUrl.host}/api/calendar/events.ics`,
  }
})

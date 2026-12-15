import { defineEventHandler, getRequestURL } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { buildAppsScriptTemplate } from '../../../utils/googleSheets'
import { readStore, toAdminGoogleSheetsConfig } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const store = await readStore()
  const reqUrl = getRequestURL(event)
  const origin = reqUrl.origin
  const cfg = toAdminGoogleSheetsConfig(store.googleSheets)

  return {
    config: cfg,
    webhookUrl: `${origin}/api/webhooks/google-sheets`,
    appsScriptCode: buildAppsScriptTemplate(origin, cfg.sheetName, cfg.webhookSecret),
    stats: {
      totalEvents: store.events.length,
      sheetSyncedEvents: store.events.filter(e => e.source === 'google-sheets').length,
      completedEvents: store.events.filter(e => e.status === 'completed').length,
      upcomingEvents: store.events.filter(e => e.status === 'scheduled' || e.status === 'in-progress' || e.status === 'planned').length,
    },
  }
})

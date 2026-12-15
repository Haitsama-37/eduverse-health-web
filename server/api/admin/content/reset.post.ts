import { createError, defineEventHandler, readBody } from 'h3'
import { buildDefaultSiteContent } from '#shared/data/defaultSiteContent'
import { CMS_SECTION_SCHEMAS } from '#shared/schemas/cmsValidation'
import type { CmsSectionKey } from '#shared/types/eduverse'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event)) as { section?: CmsSectionKey }
  const section = body?.section
  if (!section || !(section in CMS_SECTION_SCHEMAS)) {
    throw createError({ statusCode: 400, statusMessage: 'Section reset tidak valid.' })
  }

  const defaults = buildDefaultSiteContent()
  const updated = await updateStore((store) => {
    ;(store.cms as unknown as Record<string, unknown>)[section] = structuredClone(defaults[section])
    store.cms.updatedAt = new Date().toISOString()
    return store.cms[section]
  })

  return { success: true, section, data: updated }
})

import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { CMS_SECTION_SCHEMAS } from '#shared/schemas/cmsValidation'
import type { CmsSectionKey } from '#shared/types/eduverse'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const section = getRouterParam(event, 'section') as CmsSectionKey | undefined
  if (!section || !(section in CMS_SECTION_SCHEMAS)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Section CMS tidak dikenal: ${section || '(kosong)'}`,
    })
  }

  const body = await readBody(event)
  const schema = CMS_SECTION_SCHEMAS[section]
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    const field = firstIssue?.path?.join('.') || section
    throw createError({
      statusCode: 400,
      statusMessage: `Validasi gagal pada "${field}": ${firstIssue?.message || 'format tidak sesuai.'}`,
    })
  }

  const updatedCms = await updateStore((store) => {
    ;(store.cms as unknown as Record<string, unknown>)[section] = parsed.data
    store.cms.updatedAt = new Date().toISOString()
    return store.cms
  })

  return {
    success: true,
    section,
    data: updatedCms[section],
    updatedAt: updatedCms.updatedAt,
  }
})

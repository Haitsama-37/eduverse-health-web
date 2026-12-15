import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { eventInputSchema } from '#shared/schemas/validation'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const id = getRouterParam(event, 'id')
  const body = await readBody(event)
  const parsed = eventInputSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Data event tidak valid.',
    })
  }

  const data = parsed.data
  if (data.endDate < data.startDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
    })
  }

  const updated = await updateStore((store) => {
    const idx = store.events.findIndex(e => e.id === id)
    if (idx === -1) return null
    const prev = store.events[idx]!
    const next = {
      ...prev,
      title: data.title,
      theme: data.theme || undefined,
      category: data.category,
      status: data.status,
      participantType: data.participantType,
      format: data.format,
      startDate: data.startDate,
      endDate: data.endDate,
      startTime: data.startTime,
      endTime: data.endTime,
      timezone: data.timezone || 'Asia/Jakarta',
      location: data.location,
      partner: data.partner || 'Eduverse Health Institute',
      price: data.price,
      quota: data.quota,
      registeredCount: data.registeredCount,
      skpInfo: data.skpInfo,
      summary: data.summary,
      description: data.description,
      programSlug: data.programSlug || undefined,
      bannerImage: data.bannerImage || undefined,
      flyerImage: data.flyerImage || undefined,
      brochureUrl: data.brochureUrl || undefined,
      objectives: data.objectives !== undefined ? (data.objectives.length ? data.objectives : undefined) : prev.objectives,
      benefits: data.benefits !== undefined ? (data.benefits.length ? data.benefits : undefined) : prev.benefits,
      targetProfessions: data.targetProfessions !== undefined ? (data.targetProfessions.length ? data.targetProfessions : undefined) : prev.targetProfessions,
      requirements: data.requirements !== undefined ? (data.requirements.length ? data.requirements : undefined) : prev.requirements,
      speakers: data.speakers !== undefined ? (data.speakers.length ? data.speakers : undefined) : prev.speakers,
      rundown: data.rundown !== undefined ? (data.rundown.length ? data.rundown : undefined) : prev.rundown,
      registrationUrl: data.registrationUrl || undefined,
      kodeRekap: data.kodeRekap || prev.kodeRekap,
      regNumber: data.regNumber || prev.regNumber,
      activityType: data.activityType || prev.activityType,
      jplJep: data.jplJep || prev.jplJep,
      driveFolderUrl: data.driveFolderUrl || prev.driveFolderUrl,
      featured: data.featured,
      published: data.published,
      updatedAt: new Date().toISOString(),
    }
    store.events[idx] = next
    return next
  })

  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Event tidak ditemukan.' })
  }

  return { success: true, event: updated }
})

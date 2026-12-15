import { createError, defineEventHandler, readBody } from 'h3'
import { eventInputSchema } from '#shared/schemas/validation'
import type { TrainingEvent } from '#shared/types/eduverse'
import { slugify } from '#shared/utils/calendar'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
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

  const now = new Date().toISOString()
  const id = `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  const newEvent: TrainingEvent = {
    id,
    slug: `${slugify(data.title)}-${id.slice(-4)}`,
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
    summary: data.summary || `Program ${data.category} ${data.title} bersama Eduverse Health.`,
    description: data.description || data.summary || data.title,
    programSlug: data.programSlug || undefined,
    bannerImage: data.bannerImage || undefined,
    flyerImage: data.flyerImage || undefined,
    brochureUrl: data.brochureUrl || undefined,
    objectives: data.objectives?.length ? data.objectives : undefined,
    benefits: data.benefits?.length ? data.benefits : undefined,
    targetProfessions: data.targetProfessions?.length ? data.targetProfessions : undefined,
    requirements: data.requirements?.length ? data.requirements : undefined,
    speakers: data.speakers?.length ? data.speakers : undefined,
    rundown: data.rundown?.length ? data.rundown : undefined,
    registrationUrl: data.registrationUrl || undefined,
    kodeRekap: data.kodeRekap || undefined,
    regNumber: data.regNumber || undefined,
    activityType: data.activityType || undefined,
    jplJep: data.jplJep || undefined,
    driveFolderUrl: data.driveFolderUrl || undefined,
    featured: data.featured,
    published: data.published,
    source: 'manual',
    createdAt: now,
    updatedAt: now,
  }

  await updateStore((store) => {
    store.events.push(newEvent)
  })

  return { success: true, event: newEvent }
})

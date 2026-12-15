import { createError, defineEventHandler, readBody } from 'h3'
import { registrationStatusLookupSchema } from '#shared/schemas/validation'
import {
  expireStaleRegistrations,
  sanitizeRegistrationForOwner,
  verifyRegistrationOwnership,
} from '../../utils/registrations'
import { updateStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = registrationStatusLookupSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Masukkan kode booking dan email / 4 digit terakhir WA.',
    })
  }

  const codeClean = parsed.data.bookingCode.trim().toUpperCase()
  const verifierClean = parsed.data.verifier.trim()

  const found = await updateStore((store) => {
    expireStaleRegistrations(store)
    const reg = store.registrations.find(
      r => (r.bookingCode || '').toUpperCase() === codeClean || r.id.toUpperCase() === codeClean,
    )
    if (!reg) return null
    if (!verifyRegistrationOwnership(reg, verifierClean)) return null
    return sanitizeRegistrationForOwner(reg, store)
  })

  if (!found) {
    throw createError({
      statusCode: 404,
      statusMessage:
        'Data pendaftaran tidak ditemukan atau verifikasi email/nomor WA tidak cocok. Pastikan kode booking & email/4 digit terakhir WA benar.',
    })
  }

  return {
    success: true,
    registration: found,
  }
})

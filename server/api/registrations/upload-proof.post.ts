import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, readMultipartFormData } from 'h3'
import {
  PRIVATE_PROOFS_DIR,
  detectProofFileType,
  expireStaleRegistrations,
  sanitizeRegistrationForOwner,
  syncEventSeatCounts,
  verifyRegistrationOwnership,
} from '../../utils/registrations'
import { updateStore } from '../../utils/store'

const MAX_PROOF_BYTES = 3 * 1024 * 1024 // 3 MB

export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)
  if (!parts || parts.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Data unggahan tidak ditemukan.' })
  }

  let bookingCode = ''
  let verifier = ''
  let paymentNote = ''
  let fileBuf: Buffer | null = null

  for (const part of parts) {
    if (part.name === 'bookingCode' && part.data) {
      bookingCode = part.data.toString('utf8').trim().toUpperCase()
    } else if (part.name === 'verifier' && part.data) {
      verifier = part.data.toString('utf8').trim()
    } else if (part.name === 'paymentNote' && part.data) {
      paymentNote = part.data.toString('utf8').trim().slice(0, 300)
    } else if (part.name === 'file' && part.data) {
      fileBuf = part.data
    }
  }

  if (!bookingCode || !verifier) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Kode booking dan verifikasi email/WA wajib disertakan.',
    })
  }
  if (!fileBuf || fileBuf.length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'Pilih file bukti transfer terlebih dahulu.' })
  }
  if (fileBuf.length > MAX_PROOF_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'Ukuran file bukti transfer maksimal 3 MB.' })
  }

  const detected = detectProofFileType(fileBuf)
  if (!detected) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Format bukti transfer harus berupa JPG, PNG, WebP, atau PDF yang valid.',
    })
  }

  const updated = await updateStore(async (store) => {
    expireStaleRegistrations(store)
    const reg = store.registrations.find(
      r => (r.bookingCode || '').toUpperCase() === bookingCode || r.id.toUpperCase() === bookingCode,
    )
    if (!reg || !verifyRegistrationOwnership(reg, verifier)) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Kode booking atau verifikasi email/WA tidak cocok.',
      })
    }

    if (!['pending_payment', 'pending_verification', 'pending_b2b_review', 'pending'].includes(reg.status)) {
      throw createError({
        statusCode: 400,
        statusMessage: `Pendaftaran berstatus "${reg.status}" tidak memerlukan unggah bukti pembayaran.`,
      })
    }

    await mkdir(PRIVATE_PROOFS_DIR, { recursive: true })
    const safeCode = (reg.bookingCode || reg.id).replace(/[^A-Z0-9-]/gi, '')
    const filename = `proof-${safeCode}-${Date.now()}.${detected.ext}`
    await writeFile(path.join(PRIVATE_PROOFS_DIR, filename), fileBuf!)

    const nowIso = new Date().toISOString()
    reg.paymentProofFile = filename
    reg.paymentProofUploadedAt = nowIso
    if (paymentNote) reg.paymentNote = paymentNote
    reg.rejectionReason = undefined
    reg.status = 'pending_verification'
    reg.updatedAt = nowIso
    syncEventSeatCounts(store)

    return sanitizeRegistrationForOwner(reg, store)
  })

  return {
    success: true,
    registration: updated,
    message: 'Bukti transfer berhasil diunggah. Tim finance Eduverse Health akan memverifikasi maksimal 1x24 jam kerja.',
  }
})

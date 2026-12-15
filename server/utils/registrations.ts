import { randomBytes } from 'node:crypto'
import path from 'node:path'
import type { EventRegistration, StoreSchema, TrainingEvent } from '#shared/types/eduverse'
import {
  ACTIVE_SEAT_HOLDING_STATUSES,
  CONFIRMED_SEAT_STATUSES,
  maskNik,
  normalizeEmail,
  normalizeWhatsAppPhone,
} from '#shared/utils/registration'

export const PRIVATE_PROOFS_DIR = path.resolve(process.cwd(), 'server', 'data', 'private-proofs')

const BOOKING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateBookingCode(existingCodes: Set<string>): string {
  const ym = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7).replace('-', '')
  for (let attempt = 0; attempt < 20; attempt++) {
    const bytes = randomBytes(4)
    let suffix = ''
    for (let i = 0; i < 4; i++) {
      suffix += BOOKING_ALPHABET[bytes[i]! % BOOKING_ALPHABET.length]
    }
    const candidate = `EDV-${ym}-${suffix}`
    if (!existingCodes.has(candidate)) return candidate
  }
  return `EDV-${ym}-${Date.now().toString(36).slice(-4).toUpperCase()}`
}

// Simple in-memory IP sliding window rate limiter (15 req / 10 min)
const rateBuckets = new Map<string, number[]>()
const RATE_WINDOW_MS = 10 * 60 * 1000
const RATE_MAX_REQUESTS = 20

export function checkRegistrationRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const key = ip || 'unknown'
  const now = Date.now()
  const cutoff = now - RATE_WINDOW_MS
  const recent = (rateBuckets.get(key) || []).filter(ts => ts > cutoff)

  if (recent.length >= RATE_MAX_REQUESTS) {
    const oldest = recent[0] || now
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000))
    rateBuckets.set(key, recent)
    return { allowed: false, retryAfterSec }
  }

  recent.push(now)
  rateBuckets.set(key, recent)
  return { allowed: true, retryAfterSec: 0 }
}

/**
 * Transitions stale pending_payment registrations past expiresAt -> expired
 * and returns the count of newly expired records.
 */
export function expireStaleRegistrations(store: StoreSchema): number {
  const nowMs = Date.now()
  const nowIso = new Date(nowMs).toISOString()
  let expiredCount = 0

  for (const reg of store.registrations) {
    if (reg.status === 'pending_payment' && reg.expiresAt) {
      const expMs = Date.parse(reg.expiresAt)
      if (!Number.isNaN(expMs) && expMs < nowMs) {
        reg.status = 'expired'
        reg.updatedAt = nowIso
        expiredCount++
      }
    }
  }

  syncEventSeatCounts(store)
  return expiredCount
}

export function computeEventSeatMetrics(
  store: StoreSchema,
  ev: TrainingEvent,
): { heldSeats: number; confirmedSeats: number; remainingSeats: number } {
  if (ev.status === 'completed' || ev.status === 'cancelled') {
    const hist = ev.registeredCount || 0
    return { heldSeats: hist, confirmedSeats: hist, remainingSeats: 0 }
  }

  const nowMs = Date.now()
  let heldSeats = 0
  let confirmedSeats = 0

  for (const reg of store.registrations) {
    if (reg.eventId !== ev.id) continue
    if (reg.status === 'pending_payment' && reg.expiresAt && Date.parse(reg.expiresAt) < nowMs) {
      continue
    }
    if (ACTIVE_SEAT_HOLDING_STATUSES.includes(reg.status)) {
      heldSeats += reg.participantsCount || 1
    }
    if (CONFIRMED_SEAT_STATUSES.includes(reg.status)) {
      confirmedSeats += reg.participantsCount || 1
    }
  }

  return {
    heldSeats,
    confirmedSeats,
    remainingSeats: Math.max(0, (ev.quota || 0) - heldSeats),
  }
}

export function syncEventSeatCounts(store: StoreSchema): void {
  for (const ev of store.events) {
    if (ev.status === 'completed' || ev.status === 'cancelled') continue
    const metrics = computeEventSeatMetrics(store, ev)
    ev.registeredCount = metrics.heldSeats
  }
}

export function attachLiveSeatMetrics(ev: TrainingEvent, store: StoreSchema): TrainingEvent {
  const metrics = computeEventSeatMetrics(store, ev)
  return {
    ...ev,
    registeredCount: ev.status === 'completed' ? ev.registeredCount : metrics.heldSeats,
    heldSeats: metrics.heldSeats,
    remainingSeats: metrics.remainingSeats,
  }
}

export function findDuplicateActiveRegistration(
  store: StoreSchema,
  params: { eventId?: string; programSlug?: string; email: string; lmsEmail: string; nik?: string },
): EventRegistration | undefined {
  const targetEmail = normalizeEmail(params.email)
  const targetLmsEmail = normalizeEmail(params.lmsEmail || params.email)
  const targetNik = (params.nik || '').replace(/\D/g, '')
  const activeSet = new Set([
    'pending',
    'contacted',
    'pending_payment',
    'pending_verification',
    'pending_b2b_review',
    'confirmed',
    'enrolled_lms',
    'waitlisted',
  ])

  return store.registrations.find((r) => {
    if (!activeSet.has(r.status)) return false
    const sameTarget = params.eventId
      ? r.eventId === params.eventId
      : params.programSlug
        ? r.programSlug === params.programSlug
        : false
    if (!sameTarget) return false

    const rEmail = normalizeEmail(r.email)
    const rLms = normalizeEmail(r.lmsEmail || r.email)
    if (rEmail === targetEmail || rLms === targetLmsEmail || rEmail === targetLmsEmail || rLms === targetEmail) {
      return true
    }
    if (targetNik.length === 16 && r.nik && r.nik.replace(/\D/g, '') === targetNik) {
      return true
    }
    return false
  })
}

export function verifyRegistrationOwnership(reg: EventRegistration, verifier: string): boolean {
  const v = verifier.trim().toLowerCase()
  if (!v) return false

  if (normalizeEmail(reg.email) === v) return true
  if (reg.lmsEmail && normalizeEmail(reg.lmsEmail) === v) return true

  const vDigits = v.replace(/\D/g, '')
  const phoneDigits = normalizeWhatsAppPhone(reg.phone)
  if (vDigits.length >= 4 && phoneDigits.endsWith(vDigits)) return true
  if (vDigits.length >= 8 && normalizeWhatsAppPhone(vDigits) === phoneDigits) return true

  return false
}

export function sanitizeRegistrationForOwner(reg: EventRegistration, store: StoreSchema) {
  const linkedEvent = reg.eventId ? store.events.find(e => e.id === reg.eventId) : undefined
  const site = store.cms.siteInfo

  return {
    id: reg.id,
    bookingCode: reg.bookingCode || reg.id,
    track: reg.track || 'paid_b2c',
    status: reg.status,
    eventId: reg.eventId,
    eventTitle: reg.eventTitle,
    programSlug: reg.programSlug,
    fullName: reg.fullName,
    certificateName: reg.certificateName || reg.fullName,
    nikMasked: maskNik(reg.nik),
    email: reg.email,
    lmsEmail: reg.lmsEmail || reg.email,
    phone: reg.phone,
    institution: reg.institution,
    city: reg.city || '',
    profession: reg.profession,
    requiresSkp: reg.requiresSkp ?? true,
    participantType: reg.participantType,
    participantsCount: reg.participantsCount,
    companyLegalName: reg.companyLegalName || '',
    companyNpwp: reg.companyNpwp || '',
    billingTerm: reg.billingTerm,
    unitPrice: reg.unitPrice ?? 0,
    discountAmount: reg.discountAmount ?? 0,
    discountLabel: reg.discountLabel || '',
    voucherCode: reg.voucherCode || '',
    totalAmount: reg.totalAmount ?? 0,
    payableNow: reg.payableNow ?? 0,
    paymentScheme: reg.paymentScheme || 'free',
    hasPaymentProof: Boolean(reg.paymentProofFile),
    paymentProofUploadedAt: reg.paymentProofUploadedAt || null,
    paymentNote: reg.paymentNote || '',
    rejectionReason: reg.rejectionReason || '',
    expiresAt: reg.expiresAt || null,
    verifiedAt: reg.verifiedAt || null,
    enrolledLmsAt: reg.enrolledLmsAt || null,
    termsAcceptedAt: reg.termsAcceptedAt || reg.createdAt,
    notes: reg.notes || '',
    createdAt: reg.createdAt,
    eventMeta: linkedEvent
      ? {
          startDate: linkedEvent.startDate,
          endDate: linkedEvent.endDate,
          startTime: linkedEvent.startTime,
          endTime: linkedEvent.endTime,
          location: linkedEvent.location,
          format: linkedEvent.format,
          category: linkedEvent.category,
          skpInfo: linkedEvent.skpInfo,
          regNumber: linkedEvent.regNumber || '',
          kodeRekap: linkedEvent.kodeRekap || '',
          slug: linkedEvent.slug,
        }
      : null,
    paymentInstructions: {
      legalEntity: site.legalEntity,
      bankName: site.bankName || 'Bank Syariah Indonesia (BSI) / Virtual Account',
      bankAccountNumber: site.bankAccountNumber || 'Konfirmasi Admin Finance Eduverse Health',
      bankAccountHolder: site.bankAccountHolder || site.legalEntity,
      taxNote:
        site.taxNote ||
        'Badan hukum PT. Smart Hospital Berkemajuan berstatus Non-PKP (invoice tanpa PPN; B2B/BUMN mendukung PPh 23 & e-Meterai PERURI).',
      whatsappNumber: site.whatsappNumber,
      courseEmail: site.courseEmail,
    },
  }
}

export function detectProofFileType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 8) return null
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' }
  }
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' }
  }
  // WebP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' }
  }
  // PDF
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { ext: 'pdf', mime: 'application/pdf' }
  }
  return null
}

function escapeCsvCell(val: unknown): string {
  return `"${String(val ?? '').replace(/"/g, '""')}"`
}

/**
 * Generates an Admin LMS Plataran Sehat Multi-Enroll ready CSV (UTF-8 BOM for Excel),
 * filtered strictly to confirmed/enrolled_lms participants, deduplicated by lowercased LMS email.
 */
export function buildLmsMultiEnrollCsv(
  registrations: EventRegistration[],
  options: { eventId?: string; quotaLimit?: number } = {},
): { csv: string; count: number } {
  let eligible = registrations.filter(
    r => (r.status === 'confirmed' || r.status === 'enrolled_lms') && (!options.eventId || r.eventId === options.eventId),
  )

  // Chronological FIFO order (first confirmed/registered gets priority)
  eligible = [...eligible].sort((a, b) =>
    (a.verifiedAt || a.createdAt).localeCompare(b.verifiedAt || b.createdAt),
  )

  const seenEmails = new Set<string>()
  const deduped: EventRegistration[] = []
  for (const reg of eligible) {
    const lmsEmail = normalizeEmail(reg.lmsEmail || reg.email)
    if (!lmsEmail || seenEmails.has(lmsEmail)) continue
    seenEmails.add(lmsEmail)
    deduped.push(reg)
    if (options.quotaLimit && options.quotaLimit > 0 && deduped.length >= options.quotaLimit) {
      break
    }
  }

  const headers = [
    'No',
    'Kode Booking',
    'Kegiatan / Program',
    'Nama Lengkap (Sertifikat)',
    'NIK (16 Digit)',
    'Alamat Email LMS Plataran Sehat',
    'Profesi SIAKPEL',
    'Institusi / Fasyankes',
    'Kota / Provinsi',
    'Nomor WhatsApp (62)',
    'Tipe',
    'Status Pendaftaran',
    'Waktu Konfirmasi',
  ]

  const rows = deduped.map((r, idx) => [
    String(idx + 1),
    r.bookingCode || r.id,
    r.eventTitle,
    r.certificateName || r.fullName,
    r.nik ? `'${r.nik}` : '-', // Leading apostrophe prevents Excel scientific notation on 16-digit NIK
    normalizeEmail(r.lmsEmail || r.email),
    r.profession,
    r.institution,
    r.city || '-',
    normalizeWhatsAppPhone(r.phone),
    r.participantType,
    r.status,
    r.verifiedAt || r.createdAt,
  ])

  const csv = '\uFEFF' + [headers, ...rows].map(line => line.map(escapeCsvCell).join(',')).join('\r\n')
  return { csv, count: deduped.length }
}

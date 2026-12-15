import { createError, defineEventHandler, getRequestIP, readBody } from 'h3'
import { registrationInputSchema } from '#shared/schemas/validation'
import type {
  EventRegistration,
  PaymentScheme,
  RegistrationStatus,
  RegistrationTrack,
} from '#shared/types/eduverse'
import {
  calculateRegistrationPricing,
  checkProfessionSkpAdvisory,
  isNonSkpProfession,
  normalizeEmail,
  normalizeWhatsAppPhone,
} from '#shared/utils/registration'
import {
  checkRegistrationRateLimit,
  computeEventSeatMetrics,
  expireStaleRegistrations,
  findDuplicateActiveRegistration,
  generateBookingCode,
  sanitizeRegistrationForOwner,
  syncEventSeatCounts,
} from '../../utils/registrations'
import { updateStore } from '../../utils/store'

export default defineEventHandler(async (event) => {
  const clientIp = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  const limit = checkRegistrationRateLimit(clientIp)
  if (!limit.allowed) {
    throw createError({
      statusCode: 429,
      statusMessage: `Terlalu banyak percobaan pendaftaran. Silakan tunggu ${limit.retryAfterSec} detik dan coba kembali.`,
    })
  }

  const body = await readBody(event)
  const parsed = registrationInputSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Data pendaftaran tidak valid.',
    })
  }

  const data = parsed.data
  const cleanEmail = normalizeEmail(data.email)
  const cleanLmsEmail = normalizeEmail(data.lmsEmail || data.email)
  const cleanPhone = normalizeWhatsAppPhone(data.phone)
  const cleanNik = (data.nik || '').replace(/\D/g, '')
  const isNonSkp = isNonSkpProfession(data.profession) || !data.requiresSkp

  // Enforce NIK (16 digits) for Individual SKP Kemenkes participants
  if (data.participantType === 'Individual' && !isNonSkp && cleanNik.length !== 16) {
    throw createError({
      statusCode: 400,
      statusMessage:
        'NIK 16 digit wajib diisi bagi peserta SKP Kemenkes (Plataran Sehat). Pilih kategori "Peserta Umum / Mahasiswa (Non-SKP)" jika tidak mengajukan SKP.',
    })
  }

  const result = await updateStore((store) => {
    expireStaleRegistrations(store)

    // Anti-duplicate guard for active registrations on the same event/program
    const duplicate = findDuplicateActiveRegistration(store, {
      eventId: data.eventId,
      programSlug: data.programSlug,
      email: cleanEmail,
      lmsEmail: cleanLmsEmail,
      nik: cleanNik,
    })
    if (duplicate) {
      throw createError({
        statusCode: 409,
        statusMessage: `Email Plataran Sehat atau NIK ini sudah terdaftar aktif pada kegiatan ini (Kode Booking: ${duplicate.bookingCode || duplicate.id}). Silakan cek status Anda di halaman Cek Status Pendaftaran.`,
      })
    }

    const linkedEvent = data.eventId ? store.events.find(e => e.id === data.eventId) : undefined
    const linkedProgram = data.programSlug
      ? store.cms.programs.find(p => p.slug === data.programSlug)
      : undefined

    // Server-authoritative unit price lookup (prevents client price tampering)
    const authoritativeUnitPrice = linkedEvent
      ? linkedEvent.price
      : linkedProgram
        ? linkedProgram.price
        : Math.max(0, Number(data.unitPrice) || 0)

    const now = new Date()
    const nowIso = now.toISOString()

    // Determine Track & Status according to Eduverse 4-Track Policy
    let track: RegistrationTrack = 'paid_b2c'
    let status: RegistrationStatus = 'pending_payment'
    let paymentScheme: PaymentScheme = data.paymentScheme || (authoritativeUnitPrice > 0 ? 'full' : 'free')
    let expiresAt: string | undefined
    let verifiedAt: string | undefined

    if (linkedEvent && (linkedEvent.status === 'completed' || linkedEvent.status === 'cancelled')) {
      track = 'inhouse_request'
      status = 'pending_b2b_review'
      paymentScheme = 'corporate_po'
    } else if (data.participantType === 'Corporate') {
      track = 'corporate_b2b'
      status = 'pending_b2b_review'
      paymentScheme = data.billingTerm === 'po_invoice' ? 'corporate_po' : data.billingTerm === 'dp_50' ? 'dp_30' : 'full'
      // 7-day corporate review/PO window
      expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
    } else {
      const seatMetrics = linkedEvent ? computeEventSeatMetrics(store, linkedEvent) : null
      if (seatMetrics && seatMetrics.remainingSeats < data.participantsCount) {
        track = 'waitlist'
        status = 'waitlisted'
        paymentScheme = authoritativeUnitPrice > 0 ? 'full' : 'free'
      } else if (authoritativeUnitPrice <= 0) {
        track = 'free'
        status = 'confirmed'
        paymentScheme = 'free'
        verifiedAt = nowIso
      } else {
        track = 'paid_b2c'
        status = 'pending_payment'
        // 24-hour Seat Hold TTL (or 6h if event starts within 48h)
        const startMs = linkedEvent ? Date.parse(`${linkedEvent.startDate}T08:00:00+07:00`) : Number.POSITIVE_INFINITY
        const hoursUntilStart = (startMs - now.getTime()) / (60 * 60 * 1000)
        const holdHours = hoursUntilStart > 0 && hoursUntilStart <= 48 ? 6 : 24
        expiresAt = new Date(now.getTime() + holdHours * 60 * 60 * 1000).toISOString()
      }
    }

    const pricing = calculateRegistrationPricing({
      unitPrice: authoritativeUnitPrice,
      participantsCount: data.participantsCount,
      paymentScheme,
      voucherCode: data.voucherCode,
    })

    const existingCodes = new Set(store.registrations.map(r => r.bookingCode).filter(Boolean))
    const bookingCode = generateBookingCode(existingCodes)
    const advisory = checkProfessionSkpAdvisory(
      data.profession,
      linkedEvent?.category || linkedProgram?.category,
      data.eventTitle,
    )

    const registration: EventRegistration = {
      id: `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      bookingCode,
      track,
      eventId: data.eventId || undefined,
      eventTitle: linkedEvent?.title || linkedProgram?.title || data.eventTitle,
      programSlug: data.programSlug || undefined,
      fullName: data.fullName,
      certificateName: data.certificateName?.trim() || data.fullName,
      nik: cleanNik || undefined,
      email: cleanEmail,
      lmsEmail: cleanLmsEmail,
      phone: cleanPhone,
      institution: data.institution,
      city: data.city?.trim() || '',
      profession: data.profession,
      requiresSkp: !isNonSkp,
      skpAdvisoryAccepted: !advisory.eligible ? true : undefined,
      participantType: data.participantType,
      participantsCount: data.participantsCount,
      companyLegalName: data.companyLegalName?.trim() || undefined,
      companyNpwp: data.companyNpwp?.trim() || undefined,
      financePicName: data.financePicName?.trim() || undefined,
      financePicEmail: data.financePicEmail?.trim() ? normalizeEmail(data.financePicEmail) : undefined,
      billingTerm: data.billingTerm,
      unitPrice: pricing.unitPrice,
      discountAmount: pricing.discountAmount,
      discountLabel: pricing.discountLabel || undefined,
      voucherCode: pricing.appliedVoucher || undefined,
      totalAmount: pricing.totalAmount,
      payableNow: pricing.payableNow,
      paymentScheme,
      expiresAt,
      verifiedAt,
      agreeDataAccuracy: true,
      agreeTermsAndPrivacy: true,
      termsAcceptedAt: nowIso,
      notes: data.notes,
      status,
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    store.registrations.unshift(registration)
    syncEventSeatCounts(store)

    return sanitizeRegistrationForOwner(registration, store)
  })

  const statusMessages: Record<string, string> = {
    confirmed: 'Pendaftaran Anda langsung TERKONFIRMASI! Simpan kode booking & tambahkan jadwal ke Google Calendar.',
    pending_payment: 'Kursi Anda berhasil dikunci sementara (Seat Hold). Silakan selesaikan pembayaran dan unggah bukti transfer sebelum batas waktu berakhir.',
    pending_b2b_review: 'Pengajuan Korporat / In-House tercatat. Tim B2B PT. Smart Hospital Berkemajuan akan mengirimkan Proforma Invoice & paket legalitas resmi.',
    waitlisted: 'Kuota saat ini penuh. Anda masuk ke Daftar Tunggu (Waitlist) prioritas tanpa biaya dan akan langsung dihubungi bila tersedia kursi.',
  }

  return {
    success: true,
    registration: result,
    message: statusMessages[result.status] || 'Pendaftaran berhasil dicatat.',
  }
})

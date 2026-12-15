import type {
  EventRegistration,
  PaymentScheme,
  RegistrationStatus,
  RegistrationTrack,
} from '../types/eduverse'
import { formatIdr } from './calendar'

export const SIAKPEL_PROFESSIONS = [
  'Dokter Umum',
  'Dokter Spesialis',
  'Perawat / Ners',
  'Ners Spesialis',
  'Bidan',
  'Apoteker',
  'Tenaga Vokasi Farmasi (TTK)',
  'Dokter Gigi',
  'Dokter Gigi Spesialis',
  'Terapis Gigi dan Mulut',
  'Fisioterapis',
  'Ahli Gizi / Nutrisionis',
  'Perekam Medis dan Informasi Kesehatan',
  'Ahli Teknologi Laboratorium Medik (ATLM)',
  'Radiografer',
  'Tenaga Kesehatan Masyarakat',
  'Psikolog Klinis',
  'Manajemen Rumah Sakit / Administrasi Kesehatan',
  'Tenaga Kesehatan Lainnya',
  'Peserta Umum / Mahasiswa (Non-SKP)',
] as const

export const ACTIVE_SEAT_HOLDING_STATUSES: RegistrationStatus[] = [
  'pending_payment',
  'pending_verification',
  'confirmed',
  'enrolled_lms',
  'completed',
]

export const CONFIRMED_SEAT_STATUSES: RegistrationStatus[] = [
  'confirmed',
  'enrolled_lms',
  'completed',
]

export function getRegistrationStatusMeta(status: RegistrationStatus) {
  switch (status) {
    case 'pending_payment':
      return {
        label: 'Menunggu Pembayaran',
        short: 'Belum Bayar',
        bg: '#FEF3C7',
        text: '#92400E',
        dot: '#D97706',
      }
    case 'pending_verification':
      return {
        label: 'Verifikasi Bukti Bayar',
        short: 'Verifikasi',
        bg: '#E0F2FE',
        text: '#0369A1',
        dot: '#0284C7',
      }
    case 'pending_b2b_review':
      return {
        label: 'Review Korporat / B2B',
        short: 'Review B2B',
        bg: '#EDE9FE',
        text: '#5B21B6',
        dot: '#7C3AED',
      }
    case 'confirmed':
      return {
        label: 'Terkonfirmasi / Lunas',
        short: 'Terkonfirmasi',
        bg: '#DCFCE7',
        text: '#166534',
        dot: '#16A34A',
      }
    case 'enrolled_lms':
      return {
        label: 'Terdaftar di LMS Plataran Sehat',
        short: 'Enrolled LMS',
        bg: '#CCFBF1',
        text: '#115E59',
        dot: '#0D9488',
      }
    case 'completed':
      return {
        label: 'Selesai / Sertifikat Terbit',
        short: 'Selesai',
        bg: '#DCFCE7',
        text: '#14532D',
        dot: '#15803D',
      }
    case 'waitlisted':
      return {
        label: 'Daftar Tunggu (Waitlist)',
        short: 'Waitlist',
        bg: '#FEF9C3',
        text: '#854D0E',
        dot: '#CA8A04',
      }
    case 'expired':
      return {
        label: 'Kedaluwarsa (Seat Dilepas)',
        short: 'Expired',
        bg: '#F1F5F9',
        text: '#475569',
        dot: '#64748B',
      }
    case 'refund_requested':
      return {
        label: 'Permohonan Refund',
        short: 'Ajuan Refund',
        bg: '#FFEDD5',
        text: '#9A3412',
        dot: '#EA580C',
      }
    case 'refunded':
      return {
        label: 'Dana Dikembalikan',
        short: 'Refunded',
        bg: '#F1F5F9',
        text: '#334155',
        dot: '#64748B',
      }
    case 'credit_voucher':
      return {
        label: 'Voucher Kredit Eduverse',
        short: 'Voucher Kredit',
        bg: '#E0E7FF',
        text: '#3730A3',
        dot: '#4F46E5',
      }
    case 'cancelled':
      return {
        label: 'Dibatalkan',
        short: 'Batal',
        bg: '#FEE2E2',
        text: '#B91C1C',
        dot: '#DC2626',
      }
    case 'contacted':
      return {
        label: 'Sudah Dihubungi',
        short: 'Dihubungi',
        bg: '#E0F2FE',
        text: '#0369A1',
        dot: '#0284C7',
      }
    case 'pending':
    default:
      return {
        label: 'Menunggu Konfirmasi',
        short: 'Pending',
        bg: '#FEF3C7',
        text: '#92400E',
        dot: '#D97706',
      }
  }
}

export function getTrackLabel(track?: RegistrationTrack): string {
  switch (track) {
    case 'free':
      return 'Gratis (Auto-Confirmed)'
    case 'paid_b2c':
      return 'Mandiri Berbayar (B2C)'
    case 'corporate_b2b':
      return 'Korporat / Instansi / BUMN (B2B)'
    case 'waitlist':
      return 'Daftar Tunggu (Waitlist)'
    case 'inhouse_request':
      return 'Permintaan Batch Baru / In-House'
    default:
      return 'Pendaftaran Reguler'
  }
}

export function normalizeEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase()
}

export function normalizeWhatsAppPhone(raw: string): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  if (digits.startsWith('8')) return `62${digits}`
  return digits
}

export function maskNik(nik?: string): string {
  const clean = String(nik || '').replace(/\D/g, '')
  if (clean.length < 8) return clean || '-'
  return `${clean.slice(0, 4)}********${clean.slice(-4)}`
}

export function isNonSkpProfession(profession: string): boolean {
  return /non-skp|peserta umum|mahasiswa/i.test(profession || '')
}

export function checkProfessionSkpAdvisory(
  profession: string,
  category?: string,
  eventTitle?: string,
): { eligible: boolean; warning?: string } {
  if (!profession) return { eligible: true }
  if (isNonSkpProfession(profession)) {
    return {
      eligible: false,
      warning:
        'Kategori Peserta Umum / Mahasiswa tidak menerima SKP Kemenkes (tetap memperoleh e-sertifikat partisipasi).',
    }
  }
  const titleLower = `${eventTitle || ''} ${category || ''}`.toLowerCase()
  const isNurseOnlyCert =
    /hemodialysis nurse|critical care nurse|cathlab assistance nurse|scrub nurse|btcls/.test(titleLower)
  if (isNurseOnlyCert && !/perawat|ners/i.test(profession)) {
    return {
      eligible: false,
      warning:
        'Program sertifikasi ini secara utama ditujukan bagi profesi Perawat / Ners sesuai kurikulum SIAKPEL Kemenkes. Pastikan prasyarat profesi Anda sebelum melakukan pembayaran.',
    }
  }
  return { eligible: true }
}

const PROMO_CODES: Record<string, { label: string; percent: number }> = {
  EARLYBIRD: { label: 'Diskon Early Bird 5%', percent: 5 },
  EDUVERSE10: { label: 'Voucher Mitra Eduverse 10%', percent: 10 },
}

export interface PricingCalculation {
  unitPrice: number
  participantsCount: number
  subtotal: number
  groupDiscountAmount: number
  voucherDiscountAmount: number
  discountAmount: number
  discountLabel: string
  totalAmount: number
  canUseDp: boolean
  payableNow: number
  remainingBalance: number
  appliedVoucher: string
}

export function calculateRegistrationPricing(input: {
  unitPrice: number
  participantsCount: number
  paymentScheme: PaymentScheme
  voucherCode?: string
}): PricingCalculation {
  const unitPrice = Math.max(0, Math.round(Number(input.unitPrice) || 0))
  const participantsCount = Math.max(1, Math.min(500, Math.round(Number(input.participantsCount) || 1)))
  const subtotal = unitPrice * participantsCount

  if (subtotal <= 0) {
    return {
      unitPrice: 0,
      participantsCount,
      subtotal: 0,
      groupDiscountAmount: 0,
      voucherDiscountAmount: 0,
      discountAmount: 0,
      discountLabel: '',
      totalAmount: 0,
      canUseDp: false,
      payableNow: 0,
      remainingBalance: 0,
      appliedVoucher: '',
    }
  }

  // Group tier discount: >= 5 participants -> 10%
  const groupDiscountAmount = participantsCount >= 5 ? Math.round(subtotal * 0.1) : 0
  const afterGroup = subtotal - groupDiscountAmount

  const codeClean = String(input.voucherCode || '').trim().toUpperCase()
  const promo = codeClean ? PROMO_CODES[codeClean] : undefined
  const voucherDiscountAmount = promo ? Math.round(afterGroup * (promo.percent / 100)) : 0
  const discountAmount = groupDiscountAmount + voucherDiscountAmount
  const totalAmount = Math.max(0, subtotal - discountAmount)

  const labels: string[] = []
  if (groupDiscountAmount > 0) labels.push('Diskon Kolektif >= 5 Peserta (10%)')
  if (promo) labels.push(promo.label)

  const canUseDp = totalAmount >= 5_000_000
  let payableNow = totalAmount
  if (input.paymentScheme === 'dp_30' && canUseDp) {
    payableNow = Math.round(totalAmount * 0.3)
  } else if (input.paymentScheme === 'corporate_po') {
    payableNow = 0
  }

  return {
    unitPrice,
    participantsCount,
    subtotal,
    groupDiscountAmount,
    voucherDiscountAmount,
    discountAmount,
    discountLabel: labels.join(' + '),
    totalAmount,
    canUseDp,
    payableNow,
    remainingBalance: Math.max(0, totalAmount - payableNow),
    appliedVoucher: promo ? codeClean : '',
  }
}

export function buildRegistrationWaMessage(
  reg: Pick<
    EventRegistration,
    'bookingCode' | 'id' | 'fullName' | 'institution' | 'eventTitle' | 'status' | 'payableNow' | 'totalAmount' | 'lmsEmail'
  >,
  brandName = 'Eduverse Health',
): string {
  const code = reg.bookingCode || reg.id
  switch (reg.status) {
    case 'pending_payment':
      return `Halo ${reg.fullName}, pengingat pendaftaran ${brandName} untuk "${reg.eventTitle}" (Kode: ${code}). Nominal tagihan: ${formatIdr(reg.payableNow || reg.totalAmount || 0)}. Silakan selesaikan pembayaran dan unggah bukti transfer melalui halaman Cek Status Pendaftaran.`
    case 'pending_verification':
      return `Halo ${reg.fullName}, bukti transfer pendaftaran "${reg.eventTitle}" (Kode: ${code}) sudah kami terima dan sedang diverifikasi tim finance ${brandName}.`
    case 'confirmed':
      return `Halo ${reg.fullName}, pendaftaran Anda pada "${reg.eventTitle}" (Kode: ${code}) telah TERKONFIRMASI LUNAS. Email Plataran Sehat tercatat: ${reg.lmsEmail || '-'}. Informasi akses kelas/LMS akan segera kami kirimkan.`
    case 'enrolled_lms':
      return `Halo ${reg.fullName}, akun LMS Plataran Sehat Anda (${reg.lmsEmail || '-'}) sudah resmi di-enroll pada kegiatan "${reg.eventTitle}" (Kode: ${code}). Silakan login ke lms.kemkes.go.id untuk memulai pembelajaran.`
    case 'waitlisted':
      return `Halo ${reg.fullName}, Anda tercatat di Daftar Tunggu (Waitlist) "${reg.eventTitle}" (Kode: ${code}). Kami akan segera menghubungi Anda jika tersedia kursi kosong atau batch baru.`
    case 'pending_b2b_review':
      return `Halo ${reg.fullName} (${reg.institution}), pengajuan Korporat/In-House "${reg.eventTitle}" (Kode: ${code}) telah kami terima. Tim B2B ${brandName} siap mengirimkan penawaran resmi & Proforma Invoice PT. Smart Hospital Berkemajuan.`
    default:
      return `Halo ${brandName}, saya ${reg.fullName} dari ${reg.institution} ingin mengonfirmasi pendaftaran "${reg.eventTitle}" dengan kode booking ${code}.`
  }
}

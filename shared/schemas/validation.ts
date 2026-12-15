import { z } from 'zod'

export const trainingCategorySchema = z.enum([
  'Certification',
  'Training',
  'Workshop',
  'Hospital Academy',
  'Continuing Education',
])

export const eventStatusSchema = z.enum([
  'scheduled',
  'in-progress',
  'planned',
  'completed',
  'cancelled',
])

export const deliveryFormatSchema = z.enum(['Offline', 'Online', 'Hybrid'])

export const participantTypeSchema = z.enum(['Individual', 'Corporate', 'Individual/Tim'])

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/
const timeRegex = /^\d{2}:\d{2}$/

export const eventSpeakerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  role: z.string().trim().min(1).max(80).default('Narasumber'),
  institution: z.string().trim().max(220).default(''),
  topic: z.string().trim().max(260).optional().or(z.literal('')),
  photo: z.string().trim().max(300).optional().or(z.literal('')),
})

export const eventRundownItemSchema = z.object({
  day: z.string().trim().max(120).optional().or(z.literal('')),
  time: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(800).optional().or(z.literal('')),
  speaker: z.string().trim().max(180).optional().or(z.literal('')),
  credit: z.string().trim().max(40).optional().or(z.literal('')),
})

export const eventInputSchema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter').max(220),
  theme: z.string().trim().max(320).optional().or(z.literal('')),
  category: trainingCategorySchema,
  status: eventStatusSchema.default('scheduled'),
  participantType: participantTypeSchema.default('Individual'),
  format: deliveryFormatSchema.default('Hybrid'),
  startDate: z.string().regex(isoDateRegex, 'Format tanggal mulai harus YYYY-MM-DD'),
  endDate: z.string().regex(isoDateRegex, 'Format tanggal selesai harus YYYY-MM-DD'),
  startTime: z.string().regex(timeRegex, 'Format jam mulai harus HH:mm').default('08:00'),
  endTime: z.string().regex(timeRegex, 'Format jam selesai harus HH:mm').default('16:30'),
  timezone: z.string().trim().default('Asia/Jakarta'),
  location: z.string().trim().min(2, 'Lokasi wajib diisi').max(260),
  partner: z.string().trim().max(160).default('Eduverse Health Institute'),
  price: z.coerce.number().min(0).default(0),
  quota: z.coerce.number().int().min(1).max(5000).default(30),
  registeredCount: z.coerce.number().int().min(0).default(0),
  skpInfo: z.string().trim().max(160).default('Terakreditasi Kemenkes RI'),
  summary: z.string().trim().max(500).default(''),
  description: z.string().trim().max(5000).default(''),
  programSlug: z.string().trim().max(120).optional().or(z.literal('')),
  bannerImage: z.string().trim().max(300).optional().or(z.literal('')),
  flyerImage: z.string().trim().max(300).optional().or(z.literal('')),
  brochureUrl: z.string().trim().max(400).optional().or(z.literal('')),
  objectives: z.array(z.string().trim().min(1).max(500)).optional(),
  benefits: z.array(z.string().trim().min(1).max(300)).optional(),
  targetProfessions: z.array(z.string().trim().min(1).max(200)).optional(),
  requirements: z.array(z.string().trim().min(1).max(300)).optional(),
  speakers: z.array(eventSpeakerSchema).optional(),
  rundown: z.array(eventRundownItemSchema).optional(),
  registrationUrl: z.string().trim().max(400).optional().or(z.literal('')),
  kodeRekap: z.string().trim().max(40).optional().or(z.literal('')),
  regNumber: z.string().trim().max(80).optional().or(z.literal('')),
  activityType: z.string().trim().max(40).optional().or(z.literal('')),
  jplJep: z.string().trim().max(40).optional().or(z.literal('')),
  driveFolderUrl: z.string().trim().max(400).optional().or(z.literal('')),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
})

export const registrationStatusSchema = z.enum([
  'pending',
  'contacted',
  'pending_payment',
  'pending_verification',
  'pending_b2b_review',
  'confirmed',
  'enrolled_lms',
  'waitlisted',
  'completed',
  'expired',
  'cancelled',
  'refund_requested',
  'refunded',
  'credit_voucher',
])

export const registrationInputSchema = z.object({
  eventId: z.string().trim().optional(),
  eventTitle: z.string().trim().min(2, 'Nama program/event wajib diisi').max(220),
  programSlug: z.string().trim().optional(),
  fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(120),
  certificateName: z.string().trim().max(150).optional().or(z.literal('')),
  nik: z
    .string()
    .trim()
    .regex(/^(\d{16})?$/, 'NIK harus terdiri dari tepat 16 digit angka')
    .optional()
    .or(z.literal('')),
  email: z.string().trim().email('Format email aktif tidak valid').max(160),
  lmsEmail: z
    .string()
    .trim()
    .email('Format Email Akun Plataran Sehat tidak valid')
    .max(160)
    .optional()
    .or(z.literal('')),
  phone: z.string().trim().min(8, 'Nomor WhatsApp minimal 8 digit').max(30),
  institution: z.string().trim().min(2, 'Institusi / Rumah Sakit wajib diisi').max(160),
  city: z.string().trim().max(120).optional().or(z.literal('')),
  profession: z.string().trim().min(2, 'Profesi wajib dipilih').max(120),
  requiresSkp: z.boolean().default(true),
  participantType: z.enum(['Individual', 'Corporate']).default('Individual'),
  participantsCount: z.coerce.number().int().min(1).max(500).default(1),
  // Corporate B2B fields
  companyLegalName: z.string().trim().max(180).optional().or(z.literal('')),
  companyNpwp: z.string().trim().max(40).optional().or(z.literal('')),
  financePicName: z.string().trim().max(120).optional().or(z.literal('')),
  financePicEmail: z.string().trim().max(160).optional().or(z.literal('')),
  billingTerm: z.enum(['full', 'dp_50', 'po_invoice']).optional(),
  // Pricing & payment preference
  unitPrice: z.coerce.number().min(0).optional(),
  paymentScheme: z.enum(['free', 'full', 'dp_30', 'corporate_po']).optional(),
  voucherCode: z.string().trim().max(40).optional().or(z.literal('')),
  // Mandatory legal consent checkboxes
  agreeDataAccuracy: z.literal(true, {
    message: 'Anda wajib menyetujui kebenaran data identitas & Email Plataran Sehat.',
  }),
  agreeTermsAndPrivacy: z.literal(true, {
    message: 'Anda wajib menyetujui Syarat & Ketentuan serta Kebijakan Privasi Eduverse Health.',
  }),
  // Anti-bot honeypot (must stay empty)
  website: z.string().max(0, 'Permintaan tidak valid.').optional().or(z.literal('')),
  notes: z.string().trim().max(1000).default(''),
})

export const registrationStatusLookupSchema = z.object({
  bookingCode: z.string().trim().min(4, 'Masukkan kode booking Anda').max(40),
  verifier: z.string().trim().min(4, 'Masukkan email atau 4 digit terakhir nomor WhatsApp Anda').max(160),
})

export const googleCalendarConfigInputSchema = z.object({
  enabled: z.boolean().default(true),
  mode: z.enum(['ics-url', 'api-key']).default('ics-url'),
  calendarId: z.string().trim().max(240).default(''),
  apiKey: z.string().trim().max(240).optional(),
  icsUrl: z.string().trim().max(500).default(''),
  defaultCategory: trainingCategorySchema.default('Training'),
  autoSyncMinutes: z.coerce.number().int().min(0).max(1440).default(60),
})

export const googleSheetsConfigInputSchema = z.object({
  enabled: z.boolean().default(true),
  mode: z.enum(['apps-script', 'csv-url', 'api-key']).default('apps-script'),
  spreadsheetId: z.string().trim().max(200).default('1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA'),
  spreadsheetName: z.string().trim().max(200).default('Rekap Kegiatan & Arsip Eduverse 2026-2027'),
  spreadsheetUrl: z.string().trim().max(500).default(''),
  sheetName: z.string().trim().max(120).default('Rekap Detail Kegiatan'),
  rootDriveFolderUrl: z.string().trim().max(500).default(''),
  appsScriptUrl: z.string().trim().max(600).default(''),
  csvUrl: z.string().trim().max(600).default(''),
  apiKey: z.string().trim().max(240).optional(),
  syncStrategy: z.enum(['mirror-sheet', 'merge']).default('mirror-sheet'),
  autoSyncMinutes: z.coerce.number().int().min(0).max(1440).default(30),
  regenerateWebhookSecret: z.boolean().optional(),
})

export const loginInputSchema = z.object({
  email: z.string().trim().email('Email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
})

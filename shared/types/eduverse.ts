export type TrainingCategory =
  | 'Certification'
  | 'Training'
  | 'Workshop'
  | 'Hospital Academy'
  | 'Continuing Education'

export type EventStatus = 'scheduled' | 'in-progress' | 'planned' | 'completed' | 'cancelled'

export type DeliveryFormat = 'Offline' | 'Online' | 'Hybrid'

export type ParticipantType = 'Individual' | 'Corporate' | 'Individual/Tim'

export interface EventSpeaker {
  name: string
  role: string // e.g. 'Narasumber', 'Keynote Speaker', 'Moderator'
  institution: string
  topic?: string
  photo?: string
}

export interface EventRundownItem {
  day?: string // e.g. 'Hari 1 · Selasa, 22 Des 2026' or 'Sabtu, 9 Jan 2027'
  time: string // e.g. '08:30 – 10:00 WIB'
  title: string
  description?: string
  speaker?: string
  credit?: string // e.g. '1.5 JEP', '1 JEP', '-'
}

export interface TrainingEvent {
  id: string
  slug: string
  title: string
  theme?: string
  category: TrainingCategory
  status: EventStatus
  participantType: ParticipantType
  format: DeliveryFormat
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  startTime: string // HH:mm (WIB)
  endTime: string // HH:mm (WIB)
  timezone: string // Asia/Jakarta
  location: string
  partner: string
  price: number // 0 = gratis / hubungi admin
  quota: number
  registeredCount: number
  skpInfo: string
  summary: string
  description: string
  programSlug?: string
  bannerImage?: string
  flyerImage?: string
  brochureUrl?: string
  objectives?: string[]
  benefits?: string[]
  targetProfessions?: string[]
  requirements?: string[]
  speakers?: EventSpeaker[]
  rundown?: EventRundownItem[]
  registrationUrl?: string
  featured: boolean
  published: boolean
  source: 'manual' | 'google-calendar' | 'ics-import' | 'google-sheets'
  /** Live computed fields returned by /api/events */
  remainingSeats?: number
  heldSeats?: number
  kodeRekap?: string
  regNumber?: string
  activityType?: string
  jplJep?: string
  materialType?: string
  lmsRegistered?: number
  lmsParticipants?: number
  lmsStatus?: string
  /** Admin-only archive folder URL on Google Drive (stripped on public /api/events) */
  driveFolderUrl?: string
  sheetRowKey?: string
  googleEventId?: string
  googleHtmlLink?: string
  createdAt: string
  updatedAt: string
}

export interface GoogleSheetsConfig {
  enabled: boolean
  mode: 'apps-script' | 'csv-url' | 'api-key'
  spreadsheetId: string
  spreadsheetName: string
  spreadsheetUrl: string
  sheetName: string
  rootDriveFolderUrl: string
  appsScriptUrl: string
  csvUrl: string
  apiKey: string
  webhookSecret: string
  syncStrategy: 'mirror-sheet' | 'merge'
  autoSyncMinutes: number
  lastSyncedAt: string | null
  lastSyncStatus: 'idle' | 'success' | 'error'
  lastSyncMessage: string
  lastSyncCount: number
}

export interface GoogleSheetsAdminConfig {
  enabled: boolean
  mode: 'apps-script' | 'csv-url' | 'api-key'
  spreadsheetId: string
  spreadsheetName: string
  spreadsheetUrl: string
  sheetName: string
  rootDriveFolderUrl: string
  appsScriptUrl: string
  csvUrl: string
  hasApiKey: boolean
  webhookSecret: string
  syncStrategy: 'mirror-sheet' | 'merge'
  autoSyncMinutes: number
  lastSyncedAt: string | null
  lastSyncStatus: 'idle' | 'success' | 'error'
  lastSyncMessage: string
  lastSyncCount: number
}

export interface GoogleCalendarConfig {
  enabled: boolean
  mode: 'ics-url' | 'api-key'
  calendarId: string
  apiKey: string
  icsUrl: string
  defaultCategory: TrainingCategory
  autoSyncMinutes: number
  lastSyncedAt: string | null
  lastSyncStatus: 'idle' | 'success' | 'error'
  lastSyncMessage: string
  lastSyncCount: number
}

export interface GoogleCalendarPublicConfig {
  enabled: boolean
  mode: 'ics-url' | 'api-key'
  calendarId: string
  hasApiKey: boolean
  icsUrl: string
  defaultCategory: TrainingCategory
  autoSyncMinutes: number
  lastSyncedAt: string | null
  lastSyncStatus: 'idle' | 'success' | 'error'
  lastSyncMessage: string
  lastSyncCount: number
}

export type RegistrationTrack =
  | 'free'
  | 'paid_b2c'
  | 'corporate_b2b'
  | 'waitlist'
  | 'inhouse_request'

export type RegistrationStatus =
  | 'pending'
  | 'contacted'
  | 'pending_payment'
  | 'pending_verification'
  | 'pending_b2b_review'
  | 'confirmed'
  | 'enrolled_lms'
  | 'waitlisted'
  | 'completed'
  | 'expired'
  | 'cancelled'
  | 'refund_requested'
  | 'refunded'
  | 'credit_voucher'

export type PaymentScheme = 'free' | 'full' | 'dp_30' | 'corporate_po'

export type BillingTerm = 'full' | 'dp_50' | 'po_invoice'

export interface EventRegistration {
  id: string
  bookingCode: string
  track: RegistrationTrack
  eventId?: string
  eventTitle: string
  programSlug?: string
  fullName: string
  certificateName: string
  nik?: string
  email: string
  lmsEmail: string
  phone: string
  institution: string
  city?: string
  profession: string
  requiresSkp: boolean
  skpAdvisoryAccepted?: boolean
  participantType: 'Individual' | 'Corporate'
  participantsCount: number
  // Corporate / B2B optional metadata
  companyLegalName?: string
  companyNpwp?: string
  financePicName?: string
  financePicEmail?: string
  billingTerm?: BillingTerm
  // Pricing & Payment lifecycle
  unitPrice: number
  discountAmount: number
  discountLabel?: string
  voucherCode?: string
  totalAmount: number
  payableNow: number
  paymentScheme: PaymentScheme
  /** Private filename in server/data/private-proofs/ (only served via /api/admin/proofs/[filename]) */
  paymentProofFile?: string
  paymentProofUploadedAt?: string
  paymentNote?: string
  rejectionReason?: string
  expiresAt?: string
  verifiedAt?: string
  enrolledLmsAt?: string
  // Legal consent audit (T&C + UU PDP)
  agreeDataAccuracy: boolean
  agreeTermsAndPrivacy: boolean
  termsAcceptedAt: string
  notes: string
  status: RegistrationStatus
  createdAt: string
  updatedAt?: string
}

export interface CourseModule {
  title: string
  topics: string[]
}

export interface ProgramItem {
  id?: string
  slug: string
  code: string
  title: string
  category: TrainingCategory
  price: number
  scheduleLabel: string
  startDate: string
  endDate: string
  format: DeliveryFormat
  partner: string
  image: string
  shortDescription: string
  fullDescription: string
  benefits: string[]
  modules: CourseModule[]
  published?: boolean
}

export interface NewsArticle {
  id?: string
  slug: string
  title: string
  category: string
  date: string
  dateLabel: string
  image: string
  excerpt: string
  paragraphs: string[]
  author: string
  published?: boolean
}

export interface BoardMember {
  id?: string
  name: string
  role: string
  institution: string
  image: string
}

export interface WhyChooseItem {
  id?: string
  number: string
  title: string
  description: string
}

export interface FaqItem {
  id?: string
  question: string
  answer: string
}

export interface PaymentMethodItem {
  name: string
  image: string
}

export interface LegalSection {
  title: string
  items: string[]
}

export interface SiteInfoContent {
  brandName: string
  fullTitle: string
  tagline: string
  legalEntity: string
  accreditationNumber: string
  accreditationLabel: string
  address: string
  phoneDisplay: string
  whatsappNumber: string
  whatsappText: string
  email: string
  courseEmail: string
  instagram: string
  instagramHandle: string
  logoLight: string
  logoDark: string
  logoMono: string
  footerDesc: string
  bankName?: string
  bankAccountNumber?: string
  bankAccountHolder?: string
  taxNote?: string
}

export interface HeroMetric {
  value: string
  label: string
}

export interface HeroContent {
  titlePrimary: string
  titleAccent: string
  description: string
  primaryCtaLabel: string
  primaryCtaLink: string
  secondaryCtaLabel: string
  secondaryCtaLink: string
  image: string
  imageBadge: string
  facilityLabel: string
  facilityValue: string
  syncLabel: string
  syncValue: string
  metrics: HeroMetric[]
}

export interface AboutUsContent {
  homeHeadline: string
  homeHeadlineAccent: string
  homeParagraph1: string
  homeParagraph2: string
  homeImage: string
  headline: string
  subheadline: string
  heroImage: string
  whoWeAre: string[]
  galleryImages: string[]
  methodologyIntro: string
  methodologies: Array<{ title: string; description: string }>
  vision: string
  missions: string[]
  scopes: Array<{ title: string; description: string }>
  ctaTitle: string
  ctaSubtitle: string
}

export interface WhyChooseSectionContent {
  headline: string
  headlineAccent: string
  intro: string
  facilityImage: string
  facilityCaption: string
  items: WhyChooseItem[]
}

export interface CorporateCtaContent {
  eyebrow: string
  headline: string
  description: string
  buttonLabel: string
}

export interface LegalContent {
  termsIntro: string
  termsSections: LegalSection[]
  privacyIntro: string
  privacySections: LegalSection[]
}

export interface SiteContentData {
  siteInfo: SiteInfoContent
  hero: HeroContent
  about: AboutUsContent
  programs: ProgramItem[]
  board: BoardMember[]
  whyChoose: WhyChooseSectionContent
  faqs: FaqItem[]
  news: NewsArticle[]
  paymentMethods: PaymentMethodItem[]
  corporateCta: CorporateCtaContent
  legal: LegalContent
  updatedAt: string
}

export type CmsSectionKey =
  | 'siteInfo'
  | 'hero'
  | 'about'
  | 'programs'
  | 'board'
  | 'whyChoose'
  | 'faqs'
  | 'news'
  | 'paymentMethods'
  | 'corporateCta'
  | 'legal'

export interface StoreSchema {
  version: number
  events: TrainingEvent[]
  registrations: EventRegistration[]
  googleCalendar: GoogleCalendarConfig
  googleSheets: GoogleSheetsConfig
  cms: SiteContentData
}

import type { EventStatus, TrainingCategory, TrainingEvent } from '../types/eduverse'

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const

export const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const

export const DAYS_SHORT_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const

export const TRAINING_CATEGORIES: TrainingCategory[] = [
  'Certification',
  'Training',
  'Workshop',
  'Hospital Academy',
  'Continuing Education',
]

export const EVENT_STATUSES: EventStatus[] = [
  'scheduled',
  'in-progress',
  'planned',
  'completed',
  'cancelled',
]

export function formatIdr(amount: number): string {
  if (!amount || amount <= 0) return 'Hubungi Tim Kami'
  return `Rp ${amount.toLocaleString('id-ID')}`
}

export function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y = 2026, m = 1, d = 1] = dateStr.split('-').map(Number)
  return { year: y, month: m, day: d }
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-'
  const { year, month, day } = parseIsoDateParts(dateStr)
  return `${String(day).padStart(2, '0')} ${MONTHS_SHORT_ID[month - 1] || ''} ${year}`
}

export function formatDateRangeId(startDate: string, endDate: string): string {
  if (!startDate) return '-'
  if (!endDate || startDate === endDate) return formatDateId(startDate)
  const s = parseIsoDateParts(startDate)
  const e = parseIsoDateParts(endDate)
  if (s.year === e.year && s.month === e.month) {
    return `${String(s.day).padStart(2, '0')} – ${String(e.day).padStart(2, '0')} ${MONTHS_SHORT_ID[s.month - 1]} ${s.year}`
  }
  if (s.year === e.year) {
    return `${String(s.day).padStart(2, '0')} ${MONTHS_SHORT_ID[s.month - 1]} – ${String(e.day).padStart(2, '0')} ${MONTHS_SHORT_ID[e.month - 1]} ${s.year}`
  }
  return `${formatDateId(startDate)} – ${formatDateId(endDate)}`
}

export function formatDaySpan(startDate: string, endDate: string): string {
  const s = parseIsoDateParts(startDate)
  const e = parseIsoDateParts(endDate || startDate)
  const d1 = String(s.day).padStart(2, '0')
  const d2 = String(e.day).padStart(2, '0')
  return d1 === d2 ? d1 : `${d1} - ${d2}`
}

function toGoogleDateTime(dateStr: string, timeStr: string): string {
  const d = dateStr.replace(/-/g, '')
  const [hh = '08', mm = '00'] = (timeStr || '08:00').split(':')
  return `${d}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`
}

export function buildGoogleCalendarTemplateUrl(ev: TrainingEvent, siteUrl = 'https://eduversehealth.id'): string {
  const start = toGoogleDateTime(ev.startDate, ev.startTime || '08:00')
  const end = toGoogleDateTime(ev.endDate || ev.startDate, ev.endTime || '16:00')
  const detailsParts = [
    ev.summary || ev.description,
    '',
    `Kategori: ${ev.category} (${ev.format})`,
    ev.partner ? `Mitra Penyelenggara: ${ev.partner}` : '',
    ev.skpInfo ? `Akreditasi / SKP: ${ev.skpInfo}` : '',
    ev.price > 0 ? `Investasi: ${formatIdr(ev.price)}` : '',
    `Info & Pendaftaran: ${ev.registrationUrl || `${siteUrl.replace(/\/$/, '')}/events/${ev.slug}`}`,
    '',
    'Eduverse Health Institute and Training Center',
    'Telp/WA: +62 857 8634 4033 | info@eduversehealth.id',
  ].filter(Boolean)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${start}/${end}`,
    ctz: ev.timezone || 'Asia/Jakarta',
    location: ev.location || 'Eduverse Health Training Center, Yogyakarta',
    details: detailsParts.join('\n'),
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function buildGoogleCalendarSubscribeUrl(feedUrl: string): string {
  const cleanUrl = feedUrl.replace(/^https?:\/\//i, 'webcal://')
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(cleanUrl)}`
}

export function getCategoryMeta(category: TrainingCategory) {
  switch (category) {
    case 'Certification':
      return {
        label: 'Certification',
        dot: '#068FED',
        bg: '#EAF5FE',
        border: '#B8DDFB',
        text: '#0362A6',
      }
    case 'Training':
      return {
        label: 'Training',
        dot: '#0F766E',
        bg: '#E8F7F5',
        border: '#A7DFD9',
        text: '#0C5D56',
      }
    case 'Workshop':
      return {
        label: 'Workshop',
        dot: '#BF8C4C',
        bg: '#FBF4EA',
        border: '#E9CFA8',
        text: '#8A5E26',
      }
    case 'Hospital Academy':
      return {
        label: 'Hospital Academy',
        dot: '#1E3A5F',
        bg: '#EEF2F7',
        border: '#C5D2E2',
        text: '#1B365D',
      }
    case 'Continuing Education':
      return {
        label: 'Continuing Education',
        dot: '#6D4C91',
        bg: '#F4EFFA',
        border: '#D7C7EA',
        text: '#533575',
      }
  }
}

export function getStatusMeta(status: EventStatus) {
  switch (status) {
    case 'scheduled':
      return {
        label: 'Terjadwal',
        dot: '#068FED',
        bg: '#EAF5FE',
        text: '#0362A6',
      }
    case 'in-progress':
      return {
        label: 'Berlangsung',
        dot: '#0D9488',
        bg: '#E6F7F5',
        text: '#0F6A62',
      }
    case 'planned':
      return {
        label: 'Direncanakan',
        dot: '#BF8C4C',
        bg: '#FBF4EA',
        text: '#8A5E26',
      }
    case 'completed':
      return {
        label: 'Selesai',
        dot: '#16A34A',
        bg: '#DCFCE7',
        text: '#166534',
      }
    case 'cancelled':
      return {
        label: 'Dibatalkan',
        dot: '#DC2626',
        bg: '#FEF2F2',
        text: '#B91C1C',
      }
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

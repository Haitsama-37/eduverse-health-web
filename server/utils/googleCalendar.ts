import type {
  GoogleCalendarConfig,
  StoreSchema,
  TrainingCategory,
  TrainingEvent,
} from '#shared/types/eduverse'
import { slugify } from '#shared/utils/calendar'
import { parseIcsToEvents, type ParsedExternalEvent } from './ics'

interface GoogleApiEventItem {
  id: string
  status?: string
  htmlLink?: string
  summary?: string
  description?: string
  location?: string
  start?: { date?: string; dateTime?: string }
  end?: { date?: string; dateTime?: string }
}

interface GoogleApiResponse {
  summary?: string
  items?: GoogleApiEventItem[]
  error?: { message?: string; code?: number }
}

function validateAllowedUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('URL Google Calendar tidak valid.')
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('URL harus menggunakan protokol HTTPS.')
  }
  const allowedHosts = ['calendar.google.com', 'www.googleapis.com']
  if (!allowedHosts.includes(parsed.hostname)) {
    throw new Error(`Host tidak diizinkan (${parsed.hostname}). Gunakan URL resmi calendar.google.com atau googleapis.com.`)
  }
  return parsed
}

function parseGoogleDateObj(obj?: { date?: string; dateTime?: string }, isEnd = false): { date: string; time: string } {
  if (!obj) return { date: '2026-12-15', time: isEnd ? '16:30' : '08:00' }
  if (obj.date) {
    const dt = new Date(`${obj.date}T00:00:00Z`)
    if (isEnd) dt.setUTCDate(dt.getUTCDate() - 1)
    return { date: dt.toISOString().slice(0, 10), time: isEnd ? '16:30' : '08:00' }
  }
  if (obj.dateTime) {
    const d = new Date(obj.dateTime)
    // Shift to Asia/Jakarta (UTC+7)
    const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000)
    return {
      date: wib.toISOString().slice(0, 10),
      time: wib.toISOString().slice(11, 16),
    }
  }
  return { date: '2026-12-15', time: isEnd ? '16:30' : '08:00' }
}

function inferCategoryFromText(text: string, fallback: TrainingCategory): TrainingCategory {
  const lower = text.toLowerCase()
  if (/sertifikasi|certification|dialisis|cathlab|btcls|critical care|scrub nurse|laparaskopi|artroskopi/.test(lower)) {
    return 'Certification'
  }
  if (/workshop|perawatan luka|transportasi medis|keperawatan gigi|seminatan/.test(lower)) {
    return 'Workshop'
  }
  if (/hospital academy|lean management|kepala ruang|manajemen rumah sakit/.test(lower)) {
    return 'Hospital Academy'
  }
  if (/cme|conference|konferensi|webinar|continuing|simposium/.test(lower)) {
    return 'Continuing Education'
  }
  if (/training|bhd|bantuan hidup dasar|code blue|pelatihan/.test(lower)) {
    return 'Training'
  }
  return fallback
}

export async function fetchEventsFromGoogleCalendar(
  cfg: GoogleCalendarConfig,
): Promise<{ calendarName: string; events: ParsedExternalEvent[] }> {
  if (cfg.mode === 'api-key') {
    if (!cfg.calendarId.trim() || !cfg.apiKey.trim()) {
      throw new Error('Calendar ID dan Google Calendar API Key wajib diisi untuk mode API v3.')
    }
    const url = new URL(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cfg.calendarId.trim())}/events`,
    )
    url.searchParams.set('key', cfg.apiKey.trim())
    url.searchParams.set('singleEvents', 'true')
    url.searchParams.set('orderBy', 'startTime')
    url.searchParams.set('maxResults', '250')
    url.searchParams.set('timeMin', '2026-01-01T00:00:00Z')

    const res = await fetch(url.toString())
    const json = (await res.json()) as GoogleApiResponse
    if (!res.ok || json.error) {
      throw new Error(json.error?.message || `Google Calendar API mengembalikan status ${res.status}`)
    }

    const items = (json.items || []).filter(i => i.summary && i.start)
    const events: ParsedExternalEvent[] = items.map((item) => {
      const start = parseGoogleDateObj(item.start, false)
      const end = parseGoogleDateObj(item.end, true)
      const safeEnd = end.date < start.date ? start.date : end.date
      const desc = (item.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
      const status: 'scheduled' | 'planned' | 'cancelled' =
        item.status === 'cancelled' ? 'cancelled' : item.status === 'tentative' ? 'planned' : 'scheduled'

      return {
        googleEventId: item.id,
        title: item.summary!.trim(),
        category: inferCategoryFromText(`${item.summary} ${desc}`, cfg.defaultCategory),
        startDate: start.date,
        endDate: safeEnd,
        startTime: start.time,
        endTime: end.time,
        location: item.location?.trim() || 'Eduverse Health Training Center',
        summary: desc.slice(0, 220) || `Agenda pelatihan ${item.summary} (Google Calendar).`,
        description: desc || `Agenda pelatihan ${item.summary}.`,
        googleHtmlLink: item.htmlLink,
        status,
      }
    })

    return { calendarName: json.summary || cfg.calendarId, events }
  }

  // Mode: ics-url (or fallback public ICS built from calendarId)
  let targetUrl = cfg.icsUrl.trim()
  if (!targetUrl && cfg.calendarId.trim()) {
    targetUrl = `https://calendar.google.com/calendar/ical/${encodeURIComponent(cfg.calendarId.trim())}/public/basic.ics`
  }
  if (!targetUrl) {
    throw new Error('Masukkan Google Calendar iCal URL (.ics) atau Calendar ID publik terlebih dahulu.')
  }

  const safeUrl = validateAllowedUrl(targetUrl)
  const res = await fetch(safeUrl.toString())
  if (!res.ok) {
    throw new Error(
      `Gagal mengunduh feed iCal Google Calendar (HTTP ${res.status}). Pastikan kalender bersifat publik atau gunakan Secret Address in iCal format.`,
    )
  }
  const icsText = await res.text()
  if (!icsText.includes('BEGIN:VCALENDAR')) {
    throw new Error('Respons dari URL bukan format iCalendar (.ics) yang valid.')
  }

  const calNameMatch = icsText.match(/X-WR-CALNAME:(.+)/)
  const calendarName = calNameMatch?.[1]?.trim() || cfg.calendarId || 'Google Calendar'
  const events = parseIcsToEvents(icsText, cfg.defaultCategory)

  return { calendarName, events }
}

export function mergeExternalEventsIntoStore(
  store: StoreSchema,
  externalEvents: ParsedExternalEvent[],
  source: 'google-calendar' | 'ics-import',
): { added: number; updated: number; total: number } {
  const now = new Date().toISOString()
  let added = 0
  let updated = 0

  for (const ext of externalEvents) {
    const existing = store.events.find(e => e.googleEventId && e.googleEventId === ext.googleEventId)
    if (existing) {
      existing.title = ext.title
      existing.startDate = ext.startDate
      existing.endDate = ext.endDate
      existing.startTime = ext.startTime
      existing.endTime = ext.endTime
      existing.location = ext.location || existing.location
      if (ext.description) existing.description = ext.description
      if (ext.summary) existing.summary = ext.summary
      if (ext.googleHtmlLink) existing.googleHtmlLink = ext.googleHtmlLink
      existing.status = ext.status === 'cancelled' ? 'cancelled' : existing.status
      existing.updatedAt = now
      updated++
    } else {
      const baseSlug = slugify(`${ext.title}-${ext.startDate}`)
      const id = `evt-gcal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
      const newEv: TrainingEvent = {
        id,
        slug: `${baseSlug}-${id.slice(-4)}`,
        title: ext.title,
        category: ext.category,
        status: ext.status,
        participantType: 'Individual',
        format: /zoom|online|daring|meet\.google/i.test(`${ext.location} ${ext.description}`)
          ? 'Online'
          : /hybrid|blended/i.test(`${ext.location} ${ext.description}`)
            ? 'Hybrid'
            : 'Offline',
        startDate: ext.startDate,
        endDate: ext.endDate,
        startTime: ext.startTime,
        endTime: ext.endTime,
        timezone: 'Asia/Jakarta',
        location: ext.location,
        partner: 'Eduverse Health Institute',
        price: 0,
        quota: 30,
        registeredCount: 0,
        skpInfo: 'Terakreditasi Kemenkes RI',
        summary: ext.summary,
        description: ext.description,
        registrationUrl: ext.registrationUrl,
        featured: false,
        published: true,
        source,
        googleEventId: ext.googleEventId,
        googleHtmlLink: ext.googleHtmlLink,
        createdAt: now,
        updatedAt: now,
      }
      store.events.push(newEv)
      added++
    }
  }

  return { added, updated, total: externalEvents.length }
}

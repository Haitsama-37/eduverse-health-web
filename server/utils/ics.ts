import type { TrainingCategory, TrainingEvent } from '#shared/types/eduverse'
import { formatIdr, slugify } from '#shared/utils/calendar'

function escapeIcsText(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
}

function unescapeIcsText(text: string): string {
  return (text || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim()
}

function foldIcsLine(line: string): string {
  if (line.length <= 74) return line
  const parts: string[] = []
  let rest = line
  parts.push(rest.slice(0, 74))
  rest = rest.slice(74)
  while (rest.length > 0) {
    parts.push(' ' + rest.slice(0, 73))
    rest = rest.slice(73)
  }
  return parts.join('\r\n')
}

function formatUtcStamp(iso?: string): string {
  const d = iso ? new Date(iso) : new Date()
  const safe = Number.isNaN(d.getTime()) ? new Date() : d
  return safe.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function toIcsLocalDateTime(dateStr: string, timeStr: string): string {
  const d = (dateStr || '2026-01-01').replace(/-/g, '')
  const [hh = '08', mm = '00'] = (timeStr || '08:00').split(':')
  return `${d}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`
}

export function generateIcsCalendar(
  events: TrainingEvent[],
  calName = 'Eduverse Health — Kalender Pelatihan',
  siteUrl = 'https://eduversehealth.id',
): string {
  const cleanSite = siteUrl.replace(/\/$/, '')
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eduverse Health Institute//Dynamic Training Calendar//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
    'X-WR-TIMEZONE:Asia/Jakarta',
    'X-WR-CALDESC:Jadwal resmi pelatihan, sertifikasi, workshop, dan seminar Eduverse Health Institute & Training Center (Terakreditasi A Paripurna Kemenkes RI).',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Jakarta',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0700',
    'TZOFFSETTO:+0700',
    'TZNAME:WIB',
    'END:STANDARD',
    'END:VTIMEZONE',
  ]

  for (const ev of events) {
    const uid = ev.googleEventId || `${ev.id}@eduversehealth.id`
    const descLines = [
      ev.summary || ev.description,
      `Kategori: ${ev.category} | Format: ${ev.format} (${ev.participantType})`,
      ev.partner ? `Mitra: ${ev.partner}` : '',
      ev.skpInfo ? `Sertifikasi / SKP: ${ev.skpInfo}` : '',
      ev.price > 0 ? `Investasi: ${formatIdr(ev.price)}` : '',
      `Detail & Daftar: ${ev.registrationUrl || `${cleanSite}/events/${ev.slug}`}`,
    ].filter(Boolean)

    const icsStatus = ev.status === 'cancelled' ? 'CANCELLED' : ev.status === 'planned' ? 'TENTATIVE' : 'CONFIRMED'

    lines.push('BEGIN:VEVENT')
    lines.push(foldIcsLine(`UID:${escapeIcsText(uid)}`))
    lines.push(`DTSTAMP:${formatUtcStamp(ev.updatedAt)}`)
    lines.push(`DTSTART;TZID=Asia/Jakarta:${toIcsLocalDateTime(ev.startDate, ev.startTime || '08:00')}`)
    lines.push(`DTEND;TZID=Asia/Jakarta:${toIcsLocalDateTime(ev.endDate || ev.startDate, ev.endTime || '16:30')}`)
    lines.push(foldIcsLine(`SUMMARY:${escapeIcsText(ev.title)}`))
    lines.push(foldIcsLine(`DESCRIPTION:${escapeIcsText(descLines.join('\n'))}`))
    if (ev.location) {
      lines.push(foldIcsLine(`LOCATION:${escapeIcsText(ev.location)}`))
    }
    lines.push(foldIcsLine(`CATEGORIES:${escapeIcsText(ev.category)}`))
    lines.push(`STATUS:${icsStatus}`)
    lines.push(foldIcsLine(`URL:${ev.registrationUrl || `${cleanSite}/events/${ev.slug}`}`))
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

function parseIcsDateValue(rawKey: string, rawVal: string, isEnd = false): { date: string; time: string } {
  const val = rawVal.trim()
  // All-day date: YYYYMMDD
  if (/^\d{8}$/.test(val)) {
    const y = Number(val.slice(0, 4))
    const m = Number(val.slice(4, 6))
    const d = Number(val.slice(6, 8))
    const dt = new Date(Date.UTC(y, m - 1, d))
    if (isEnd) {
      // RFC 5545 DTEND for VALUE=DATE is exclusive
      dt.setUTCDate(dt.getUTCDate() - 1)
    }
    const iso = dt.toISOString().slice(0, 10)
    return { date: iso, time: isEnd ? '16:30' : '08:00' }
  }

  // UTC timestamp: YYYYMMDDTHHMMSSZ -> convert to Asia/Jakarta (UTC+7)
  if (/^\d{8}T\d{6}Z$/.test(val)) {
    const isoUtc = `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}T${val.slice(9, 11)}:${val.slice(11, 13)}:${val.slice(13, 15)}Z`
    const d = new Date(isoUtc)
    const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000)
    return {
      date: wib.toISOString().slice(0, 10),
      time: wib.toISOString().slice(11, 16),
    }
  }

  // Local / TZID timestamp: YYYYMMDDTHHMMSS
  if (/^\d{8}T\d{6}$/.test(val)) {
    return {
      date: `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`,
      time: `${val.slice(9, 11)}:${val.slice(11, 13)}`,
    }
  }

  // Fallback
  const fallback = rawKey ? '2026-12-15' : '2026-12-15'
  return { date: fallback, time: isEnd ? '16:30' : '08:00' }
}

function inferCategory(text: string, fallback: TrainingCategory): TrainingCategory {
  const lower = text.toLowerCase()
  if (/sertifikasi|certification|dialisis|cathlab|btcls|critical care|scrub nurse|laparaskopi|artroskopi/.test(lower)) {
    return 'Certification'
  }
  if (/workshop|perawatan luka|transportasi medis|keperawatan gigi|seminatan/.test(lower)) {
    return 'Workshop'
  }
  if (/hospital academy|lean management|kepala ruang|manajemen rumah sakit|akreditasi rs/.test(lower)) {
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

export interface ParsedExternalEvent {
  googleEventId: string
  title: string
  category: TrainingCategory
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  location: string
  summary: string
  description: string
  registrationUrl?: string
  googleHtmlLink?: string
  status: 'scheduled' | 'planned' | 'cancelled'
}

export function parseIcsToEvents(
  icsText: string,
  defaultCategory: TrainingCategory = 'Training',
): ParsedExternalEvent[] {
  // Unfold RFC 5545 folded lines
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '')
  const rawLines = unfolded.split(/\r?\n/)

  const events: ParsedExternalEvent[] = []
  let current: Record<string, { key: string; value: string }> | null = null

  for (const line of rawLines) {
    if (line === 'BEGIN:VEVENT') {
      current = {}
      continue
    }
    if (line === 'END:VEVENT') {
      if (current && current.SUMMARY && current.DTSTART) {
        const title = unescapeIcsText(current.SUMMARY.value)
        const start = parseIcsDateValue(current.DTSTART.key, current.DTSTART.value, false)
        const end = current.DTEND
          ? parseIcsDateValue(current.DTEND.key, current.DTEND.value, true)
          : { date: start.date, time: '16:30' }
        const safeEndDate = end.date < start.date ? start.date : end.date
        const description = current.DESCRIPTION ? unescapeIcsText(current.DESCRIPTION.value) : ''
        const location = current.LOCATION ? unescapeIcsText(current.LOCATION.value) : 'Eduverse Health Training Center'
        const rawStatus = (current.STATUS?.value || '').toUpperCase()
        const status: 'scheduled' | 'planned' | 'cancelled' =
          rawStatus === 'CANCELLED' ? 'cancelled' : rawStatus === 'TENTATIVE' ? 'planned' : 'scheduled'
        const uid = (current.UID?.value || `${slugify(title)}-${start.date}`).trim()

        events.push({
          googleEventId: uid,
          title,
          category: inferCategory(`${title} ${current.CATEGORIES?.value || ''} ${description}`, defaultCategory),
          startDate: start.date,
          endDate: safeEndDate,
          startTime: start.time,
          endTime: end.time,
          location,
          summary: description.split('\n')[0]?.slice(0, 220) || `Agenda pelatihan ${title} dari Google Calendar.`,
          description: description || `Agenda pelatihan ${title}.`,
          registrationUrl: current.URL?.value?.trim(),
          status,
        })
      }
      current = null
      continue
    }

    if (!current) continue
    const sepIdx = line.indexOf(':')
    if (sepIdx === -1) continue
    const fullKey = line.slice(0, sepIdx)
    const value = line.slice(sepIdx + 1)
    const baseKey = fullKey.split(';')[0]?.toUpperCase() || ''
    if (baseKey) {
      current[baseKey] = { key: fullKey, value }
    }
  }

  return events
}

import { timingSafeEqual } from 'node:crypto'
import type {
  DeliveryFormat,
  EventStatus,
  GoogleSheetsConfig,
  ParticipantType,
  StoreSchema,
  TrainingCategory,
  TrainingEvent,
} from '#shared/types/eduverse'
import { slugify } from '#shared/utils/calendar'
import { readStore, updateStore } from './store'

export interface ParsedSheetEvent {
  sheetRowKey: string
  kodeRekap: string
  title: string
  kelompok: string
  activityType: string
  regNumber: string
  suratApNo: string
  startDate: string
  endDate: string
  status: EventStatus
  format: DeliveryFormat
  category: TrainingCategory
  participantType: ParticipantType
  materialType: string
  jplJep: string
  skpInfo: string
  partner: string
  quota: number
  lmsRegistered: number
  lmsParticipants: number
  lmsStatus: string
  location: string
  startTime: string
  endTime: string
  driveFolderUrl?: string
  summary: string
  description: string
}

const MONTH_MAP: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, nop: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
}

const ALLOWED_SHEET_HOSTS = new Set([
  'docs.google.com',
  'sheets.googleapis.com',
  'script.google.com',
  'script.googleusercontent.com',
])

export function validateGoogleSheetsUrl(rawUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    throw new Error('URL Google Sheets / Apps Script tidak valid.')
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('URL sinkronisasi wajib menggunakan protokol HTTPS.')
  }
  if (!ALLOWED_SHEET_HOSTS.has(parsed.hostname)) {
    throw new Error(
      `Host tidak diizinkan (${parsed.hostname}). Gunakan URL resmi docs.google.com, sheets.googleapis.com, atau script.google.com.`,
    )
  }
  return parsed
}

export function extractSpreadsheetId(input: string): string {
  const clean = input.trim()
  const match = clean.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/)
  if (match?.[1]) return match[1]
  return clean
}

export function parseCsvMatrix(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
      i++
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

export function parseFlexibleDate(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null

  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 30000 && raw < 70000) {
    // Excel / Google Sheets serial date (days since 1899-12-30)
    const utcMs = Date.UTC(1899, 11, 30) + Math.round(raw) * 86400_000
    return new Date(utcMs).toISOString().slice(0, 10)
  }

  const s = String(raw).trim()
  if (!s || s === '-') return null

  // ISO YYYY-MM-DD or ISO datetime
  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]!.padStart(2, '0')}-${isoMatch[3]!.padStart(2, '0')}`
  }

  // DD MMM YYYY (Indonesian or English, e.g. "16 Mei 2026", "09 Jan 2027")
  const dmyText = s.match(/^(\d{1,2})[\s-]+([a-zA-Z]+)[\s,-]+(\d{4})$/)
  if (dmyText) {
    const day = Number(dmyText[1])
    const month = MONTH_MAP[dmyText[2]!.toLowerCase()]
    const year = Number(dmyText[3])
    if (month && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const slashMatch = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (slashMatch) {
    const a = Number(slashMatch[1])
    const b = Number(slashMatch[2])
    const y = Number(slashMatch[3])
    // Prefer DD/MM/YYYY unless second part > 12
    const day = b > 12 ? b : a
    const month = b > 12 ? a : b
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }

  // Fallback JS Date parser (e.g. "Sat May 16 2026 ...")
  const dt = new Date(s)
  if (!Number.isNaN(dt.getTime())) {
    const wib = new Date(dt.getTime() + 7 * 60 * 60 * 1000)
    return wib.toISOString().slice(0, 10)
  }

  return null
}

function parseIntSafe(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.max(0, Math.round(val))
  const cleaned = String(val ?? '').replace(/[^\d.-]/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback
}

function parseFloatSafe(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  const cleaned = String(val ?? '').replace(',', '.').replace(/[^\d.-]/g, '')
  if (!cleaned) return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

function mapCategory(activityType: string, title: string, partner: string): TrainingCategory {
  const jenis = activityType.trim().toLowerCase()
  const hay = `${title} ${partner}`.toLowerCase()
  if (jenis.includes('workshop')) return 'Workshop'
  if (jenis.includes('pelatihan')) {
    if (/btcls|dialisis|cathlab|critical care|scrub nurse|sertifikasi/.test(hay)) {
      return 'Certification'
    }
    return 'Training'
  }
  if (/hospital|rumah sakit|myham|idrg|akreditasi|health economics|manajemen/.test(hay)) {
    return 'Hospital Academy'
  }
  return 'Continuing Education'
}

function mapFormat(metode: string): DeliveryFormat {
  const m = metode.trim().toLowerCase()
  if (m.includes('online') || m.includes('daring')) return 'Online'
  if (m.includes('blended') || m.includes('hybrid')) return 'Hybrid'
  return 'Offline'
}

function mapStatus(rawStatus: string, endDate: string): EventStatus {
  const s = rawStatus.trim().toLowerCase()
  if (s.includes('selesai') || s.includes('completed') || s.includes('done')) return 'completed'
  if (s.includes('berlangsung') || s.includes('progress') || s.includes('buka') || s.includes('open')) return 'in-progress'
  if (s.includes('batal') || s.includes('cancel')) return 'cancelled'
  if (s.includes('rencana') || s.includes('planned') || s.includes('draf')) return 'planned'
  if (s.includes('terjadwal') || s.includes('scheduled')) return 'scheduled'
  // Infer by date if status blank
  const today = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return endDate < today ? 'completed' : 'scheduled'
}

function defaultLocationForFormat(fmt: DeliveryFormat): string {
  if (fmt === 'Online') return 'Online (LMS Plataran Sehat / Zoom)'
  if (fmt === 'Hybrid') return 'Hybrid (LMS Plataran Sehat & Eduverse Health Training Center, Yogyakarta)'
  return 'Yogyakarta (Klasikal / Offline)'
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

interface ColumnIndexMap {
  kodeRekap: number
  title: number
  kelompok: number
  activityType: number
  regNumber: number
  suratApNo: number
  startDate: number
  endDate: number
  status: number
  metode: number
  materialType: number
  jplVal: number
  jplUnit: number
  skp: number
  profesi: number
  bentuk: number
  partner: number
  quota: number
  lmsRegistered: number
  lmsParticipants: number
  lmsStatus: number
  driveUrl: number
  location: number
  headerRowIndex: number
}

function detectColumns(matrix: string[][]): ColumnIndexMap {
  // Default positional indices matching "Rekap Detail Kegiatan" (A=0 .. AI=34)
  const fallback: ColumnIndexMap = {
    kodeRekap: 1,
    title: 3,
    kelompok: 4,
    activityType: 5,
    regNumber: 6,
    suratApNo: 7,
    startDate: 8,
    endDate: 9,
    status: 11,
    metode: 12,
    materialType: 13,
    jplVal: 14,
    jplUnit: 15,
    skp: 16,
    profesi: 17,
    bentuk: 18,
    partner: 19,
    quota: 23,
    lmsRegistered: 24,
    lmsParticipants: 25,
    lmsStatus: 28,
    driveUrl: 33,
    location: -1,
    headerRowIndex: -1,
  }

  const scanLimit = Math.min(matrix.length, 10)
  for (let r = 0; r < scanLimit; r++) {
    const normRow = (matrix[r] || []).map(c => normalizeHeader(String(c ?? '')))
    const titleIdx = normRow.findIndex(h => h.includes('nama kegiatan') || h === 'judul' || h === 'event' || h === 'title')
    const startIdx = normRow.findIndex(h => h.includes('tgl mulai') || h.includes('tanggal mulai') || h === 'start date' || h === 'startdate')
    if (titleIdx !== -1 && startIdx !== -1) {
      const find = (pred: (h: string) => boolean, def: number) => {
        const idx = normRow.findIndex(pred)
        return idx !== -1 ? idx : def
      }
      return {
        kodeRekap: find(h => h.includes('kode rekap') || h === 'kode', fallback.kodeRekap),
        title: titleIdx,
        kelompok: find(h => h === 'kelompok', fallback.kelompok),
        activityType: find(h => h.includes('jenis kegiatan') || h === 'jenis', fallback.activityType),
        regNumber: find(h => h.includes('nomor registrasi') || h.includes('siakpel'), fallback.regNumber),
        suratApNo: find(h => h.includes('surat ap'), fallback.suratApNo),
        startDate: startIdx,
        endDate: find(h => h.includes('tgl selesai') || h.includes('tanggal selesai') || h === 'end date' || h === 'enddate', startIdx),
        status: find(h => h.includes('status pelaksanaan') || h === 'status', fallback.status),
        metode: find(h => h === 'metode' || h === 'format', fallback.metode),
        materialType: find(h => h.includes('jenis materi'), fallback.materialType),
        jplVal: find(h => h.includes('jpl') || h.includes('jep'), fallback.jplVal),
        jplUnit: find(h => h === 'satuan', fallback.jplUnit),
        skp: find(h => h.includes('skp'), fallback.skp),
        profesi: find(h => h.includes('profesi'), fallback.profesi),
        bentuk: find(h => h.includes('bentuk'), fallback.bentuk),
        partner: find(h => h.includes('mitra') || h.includes('klien') || h === 'partner', fallback.partner),
        quota: find(h => h === 'kuota' || h === 'quota', fallback.quota),
        lmsRegistered: find(h => h.includes('pendaftar'), fallback.lmsRegistered),
        lmsParticipants: find(h => h.includes('peserta aktif'), fallback.lmsParticipants),
        lmsStatus: find(h => h.includes('status lms'), fallback.lmsStatus),
        driveUrl: find(h => h.includes('link folder') || h.includes('drive url'), fallback.driveUrl),
        location: find(h => h === 'lokasi' || h === 'tempat' || h === 'location', -1),
        headerRowIndex: r,
      }
    }
  }

  return fallback
}

function buildParsedEventFromFields(f: {
  kodeRekap: string
  title: string
  kelompok: string
  activityType: string
  regNumber: string
  suratApNo: string
  startDateRaw: unknown
  endDateRaw: unknown
  statusRaw: string
  metodeRaw: string
  materialType: string
  jplValRaw: unknown
  jplUnit: string
  skpRaw: string
  profesiRaw: unknown
  bentuk: string
  partner: string
  quotaRaw: unknown
  lmsRegisteredRaw: unknown
  lmsParticipantsRaw: unknown
  lmsStatus: string
  driveUrl: string
  locationRaw?: string
}): ParsedSheetEvent | null {
  const title = f.title.trim()
  if (!title) return null
  // Skip summary/total rows
  if (/^total\b/i.test(title) || /kegiatan resmi\s*\(/i.test(title) || /^total\b/i.test(f.kodeRekap)) {
    return null
  }

  const startDate = parseFlexibleDate(f.startDateRaw)
  if (!startDate) return null
  const endDateCandidate = parseFlexibleDate(f.endDateRaw) || startDate
  const endDate = endDateCandidate < startDate ? startDate : endDateCandidate

  const activityType = f.activityType.trim() || 'Webinar'
  const kelompok = f.kelompok.trim() || (activityType.toLowerCase() === 'pelatihan' ? 'Pelatihan' : 'Non-Pelatihan (Penkom)')
  const partner = f.partner.trim() && f.partner.trim() !== '-' ? f.partner.trim() : 'Eduverse Health Institute'
  const fmt = mapFormat(f.metodeRaw)
  const status = mapStatus(f.statusRaw, endDate)
  const category = mapCategory(activityType, title, partner)

  const jplNum = parseFloatSafe(f.jplValRaw)
  const jplUnit = f.jplUnit.trim() || (activityType.toLowerCase() === 'pelatihan' ? 'JPL' : 'JEP')
  const jplJep = jplNum !== null && jplNum > 0
    ? `${Number.isInteger(jplNum) ? jplNum : Number(jplNum.toFixed(1))} ${jplUnit}`
    : ''

  const skpClean = f.skpRaw.trim()
  const profNum = parseIntSafe(f.profesiRaw, 0)
  const skpParts: string[] = []
  if (jplJep) skpParts.push(jplJep)
  if (skpClean && skpClean !== '-') skpParts.push(`${skpClean} SKP Kemenkes RI`)
  if (profNum > 0) skpParts.push(`${profNum} Profesi`)
  const skpInfo = skpParts.length ? skpParts.join(' · ') : 'Terakreditasi Kemenkes RI'

  const quota = Math.max(1, parseIntSafe(f.quotaRaw, 30))
  const lmsRegistered = parseIntSafe(f.lmsRegisteredRaw, 0)
  const lmsParticipants = parseIntSafe(f.lmsParticipantsRaw, 0)
  const lmsStatus = f.lmsStatus.trim() || (status === 'completed' ? 'Terbit' : 'Draf')
  const regNumber = f.regNumber.trim() === '-' ? '' : f.regNumber.trim()
  const regCode = regNumber.split('/')[0]?.trim() || ''
  const kodeRekap = f.kodeRekap.trim() && f.kodeRekap.trim() !== '-' ? f.kodeRekap.trim() : (regCode ? `REG-${regCode}` : slugify(`${title}-${startDate}`).slice(0, 28).toUpperCase())
  const sheetRowKey = kodeRekap

  const participantType: ParticipantType =
    /pt\s*kereta\s*api|pt\s*kai/i.test(partner)
      ? 'Corporate'
      : f.bentuk.trim().toLowerCase() === 'kerjasama'
        ? 'Individual/Tim'
        : 'Individual'

  const location = f.locationRaw?.trim() || defaultLocationForFormat(fmt)
  const isFullDay = /pelatihan|workshop/i.test(activityType)
  const startTime = '08:00'
  const endTime = isFullDay ? '16:30' : '13:00'

  const materialType = f.materialType.trim() || 'Kesehatan Umum'
  const driveUrlClean = f.driveUrl.trim().startsWith('https://drive.google.com/') ? f.driveUrl.trim() : undefined

  const summary =
    status === 'completed'
      ? `${activityType} (${fmt}) teregistrasi SIAKPEL Kemenkes RI${regNumber ? ` (${regNumber})` : ''} bersama ${partner}. Telah terlaksana dengan ${lmsParticipants || lmsRegistered} peserta aktif LMS Plataran Sehat.`
      : `${activityType} (${fmt}) teregistrasi resmi SIAKPEL Kemenkes RI${regNumber ? ` (${regNumber})` : ''} bersama ${partner} — kuota ${quota} peserta (${skpInfo}).`

  const descParts = [
    `${title} merupakan kegiatan resmi ${kelompok} (${activityType}) Eduverse Health Institute${regNumber ? ` dengan nomor registrasi SIAKPEL ${regNumber}` : ''}.`,
    `Metode penyelenggaraan: ${f.metodeRaw.trim() || fmt}, kategori materi ${materialType}, bobot ${skpInfo}, mitra penyelenggara ${partner}.`,
  ]
  if (f.suratApNo.trim() && f.suratApNo.trim() !== '-') {
    descParts.push(`Nomor Surat Akreditasi Pelatihan (AP): ${f.suratApNo.trim()}.`)
  }
  if (status === 'completed') {
    descParts.push(
      `Realisasi LMS Plataran Sehat: ${lmsRegistered} pendaftar dan ${lmsParticipants} peserta aktif dari kuota ${quota} peserta (Status LMS: ${lmsStatus}).`,
    )
  } else {
    descParts.push(`Status: Terjadwal dengan kuota ${quota} peserta. Daftar sekarang atau tambahkan ke Google Calendar Anda.`)
  }

  return {
    sheetRowKey,
    kodeRekap,
    title,
    kelompok,
    activityType,
    regNumber,
    suratApNo: f.suratApNo.trim(),
    startDate,
    endDate,
    status,
    format: fmt,
    category,
    participantType,
    materialType,
    jplJep,
    skpInfo,
    partner,
    quota,
    lmsRegistered,
    lmsParticipants,
    lmsStatus,
    location,
    startTime,
    endTime,
    driveFolderUrl: driveUrlClean,
    summary,
    description: descParts.join(' '),
  }
}

export function parseMatrixToSheetEvents(matrix: string[][]): ParsedSheetEvent[] {
  if (!matrix.length) return []
  const cols = detectColumns(matrix)
  const startRow = cols.headerRowIndex >= 0 ? cols.headerRowIndex + 1 : 0
  const results: ParsedSheetEvent[] = []

  const getCell = (row: string[], idx: number): string => (idx >= 0 && idx < row.length ? String(row[idx] ?? '').trim() : '')

  for (let r = startRow; r < matrix.length; r++) {
    const row = matrix[r]
    if (!row || row.every(c => !String(c ?? '').trim())) continue
    const parsed = buildParsedEventFromFields({
      kodeRekap: getCell(row, cols.kodeRekap),
      title: getCell(row, cols.title),
      kelompok: getCell(row, cols.kelompok),
      activityType: getCell(row, cols.activityType),
      regNumber: getCell(row, cols.regNumber),
      suratApNo: getCell(row, cols.suratApNo),
      startDateRaw: row[cols.startDate],
      endDateRaw: row[cols.endDate],
      statusRaw: getCell(row, cols.status),
      metodeRaw: getCell(row, cols.metode),
      materialType: getCell(row, cols.materialType),
      jplValRaw: row[cols.jplVal],
      jplUnit: getCell(row, cols.jplUnit),
      skpRaw: getCell(row, cols.skp),
      profesiRaw: row[cols.profesi],
      bentuk: getCell(row, cols.bentuk),
      partner: getCell(row, cols.partner),
      quotaRaw: row[cols.quota],
      lmsRegisteredRaw: row[cols.lmsRegistered],
      lmsParticipantsRaw: row[cols.lmsParticipants],
      lmsStatus: getCell(row, cols.lmsStatus),
      driveUrl: getCell(row, cols.driveUrl),
      locationRaw: cols.location >= 0 ? getCell(row, cols.location) : undefined,
    })
    if (parsed) results.push(parsed)
  }

  return results
}

export function parseObjectsToSheetEvents(rows: Array<Record<string, unknown>>): ParsedSheetEvent[] {
  const results: ParsedSheetEvent[] = []
  for (const obj of rows) {
    const pick = (...keys: string[]): unknown => {
      for (const k of keys) {
        if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k]
      }
      // Case-insensitive partial lookup
      const entries = Object.entries(obj)
      for (const k of keys) {
        const nk = normalizeHeader(k)
        const found = entries.find(([ek]) => normalizeHeader(ek) === nk || normalizeHeader(ek).includes(nk))
        if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
          return found[1]
        }
      }
      return ''
    }

    const parsed = buildParsedEventFromFields({
      kodeRekap: String(pick('kodeRekap', 'kode_rekap', 'Kode Rekap', 'kode')),
      title: String(pick('title', 'judul', 'Nama Kegiatan / Event', 'Nama Kegiatan')),
      kelompok: String(pick('kelompok', 'Kelompok')),
      activityType: String(pick('activityType', 'jenis_kegiatan', 'Jenis Kegiatan')),
      regNumber: String(pick('regNumber', 'reg_no', 'Nomor Registrasi SIAKPEL')),
      suratApNo: String(pick('suratApNo', 'surat_ap_no', 'Nomor Surat AP')),
      startDateRaw: pick('startDate', 'tgl_mulai', 'Tgl Mulai', 'Tanggal Mulai'),
      endDateRaw: pick('endDate', 'tgl_selesai', 'Tgl Selesai', 'Tanggal Selesai'),
      statusRaw: String(pick('status', 'status_pelaksanaan', 'Status Pelaksanaan')),
      metodeRaw: String(pick('metode', 'format', 'Metode')),
      materialType: String(pick('materialType', 'jenis_materi', 'Jenis Materi')),
      jplValRaw: pick('jplVal', 'jpl_jep_val', 'JPL / JEP'),
      jplUnit: String(pick('jplUnit', 'jpl_jep_unit', 'Satuan')),
      skpRaw: String(pick('skp', 'skp_display', 'SKP Peserta')),
      profesiRaw: pick('profesi', 'profesi_disetujui', 'Profesi Disetujui'),
      bentuk: String(pick('bentuk', 'Bentuk SIAKPEL')),
      partner: String(pick('partner', 'mitra', 'Nama Mitra / Klien')),
      quotaRaw: pick('quota', 'kuota', 'Kuota'),
      lmsRegisteredRaw: pick('lmsRegistered', 'lms_pendaftar', 'Pendaftar LMS'),
      lmsParticipantsRaw: pick('lmsParticipants', 'lms_peserta', 'Peserta Aktif LMS'),
      lmsStatus: String(pick('lmsStatus', 'lms_status', 'Status LMS')),
      driveUrl: String(pick('driveFolderUrl', 'drive_url', 'Link Folder Google Drive')),
      locationRaw: String(pick('location', 'tempat', 'Lokasi') || ''),
    })
    if (parsed) results.push(parsed)
  }
  return results
}

export function parseCsvTextToSheetEvents(csvText: string): ParsedSheetEvent[] {
  const trimmed = csvText.trim()
  if (/^<!doctype\s+html|^<html/i.test(trimmed)) {
    throw new Error(
      'Spreadsheet bersifat privat (Google meminta login). Gunakan mode Google Apps Script Web App (spreadsheet tetap 100% privat) atau aktifkan "Publish to the web (CSV)" khusus tab Rekap Detail Kegiatan.',
    )
  }
  const matrix = parseCsvMatrix(trimmed)
  return parseMatrixToSheetEvents(matrix)
}

export async function fetchEventsFromGoogleSheets(
  cfg: GoogleSheetsConfig,
): Promise<{ sourceLabel: string; events: ParsedSheetEvent[] }> {
  const spreadsheetId = extractSpreadsheetId(cfg.spreadsheetId || cfg.spreadsheetUrl)
  const sheetName = (cfg.sheetName || 'Rekap Detail Kegiatan').trim()

  if (cfg.mode === 'apps-script') {
    if (!cfg.appsScriptUrl.trim()) {
      throw new Error(
        'URL Google Apps Script Web App belum diisi. Salin kode Apps Script di panel bawah, deploy sebagai Web App pada Google Spreadsheet Anda, lalu tempel URL /exec di sini.',
      )
    }
    const safeUrl = validateGoogleSheetsUrl(cfg.appsScriptUrl)
    if (cfg.webhookSecret && !safeUrl.searchParams.has('secret')) {
      safeUrl.searchParams.set('secret', cfg.webhookSecret)
    }
    const res = await fetch(safeUrl.toString(), { redirect: 'follow' })
    const rawText = await res.text()
    if (!res.ok) {
      throw new Error(`Google Apps Script mengembalikan HTTP ${res.status}. Pastikan akses Web App diatur ke "Anyone".`)
    }
    if (/^<!doctype\s+html|^<html/i.test(rawText.trim())) {
      throw new Error('Apps Script mengembalikan halaman HTML login. Pastikan deployment Web App diatur: Execute as "Me" & Who has access "Anyone".')
    }
    let payload: any
    try {
      payload = JSON.parse(rawText)
    } catch {
      throw new Error('Respons Google Apps Script bukan JSON yang valid.')
    }
    if (payload.error) {
      throw new Error(String(payload.error))
    }
    const events = Array.isArray(payload.values)
      ? parseMatrixToSheetEvents(payload.values)
      : Array.isArray(payload.rows)
        ? parseObjectsToSheetEvents(payload.rows)
        : Array.isArray(payload.events)
          ? parseObjectsToSheetEvents(payload.events)
          : Array.isArray(payload)
            ? parseObjectsToSheetEvents(payload)
            : []

    return {
      sourceLabel: payload.spreadsheetName || `${cfg.spreadsheetName} (${sheetName})`,
      events,
    }
  }

  if (cfg.mode === 'api-key') {
    if (!spreadsheetId || !cfg.apiKey.trim()) {
      throw new Error('Spreadsheet ID dan Google Sheets API Key wajib diisi untuk mode Sheets API v4.')
    }
    const range = `'${sheetName.replace(/'/g, "''")}'!A1:AI500`
    const url = new URL(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    )
    url.searchParams.set('key', cfg.apiKey.trim())
    const res = await fetch(url.toString())
    const json = (await res.json()) as { values?: string[][]; error?: { message?: string } }
    if (!res.ok || json.error) {
      throw new Error(json.error?.message || `Google Sheets API v4 mengembalikan status ${res.status}.`)
    }
    const events = parseMatrixToSheetEvents(json.values || [])
    return { sourceLabel: `${cfg.spreadsheetName} (${sheetName})`, events }
  }

  // Mode: csv-url (direct Published CSV or GViz CSV)
  const targetUrl =
    cfg.csvUrl.trim() ||
    (spreadsheetId
      ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`
      : '')

  if (!targetUrl) {
    throw new Error('Masukkan Spreadsheet ID atau URL Published CSV Google Sheets terlebih dahulu.')
  }

  const safeUrl = validateGoogleSheetsUrl(targetUrl)
  const res = await fetch(safeUrl.toString(), { redirect: 'follow' })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(
      `Gagal mengunduh CSV Google Sheets (HTTP ${res.status}). Jika spreadsheet bersifat privat, gunakan mode Google Apps Script Web App agar spreadsheet tetap privat namun tersinkronisasi live.`,
    )
  }
  const events = parseCsvTextToSheetEvents(text)
  return { sourceLabel: `${cfg.spreadsheetName} (${sheetName})`, events }
}

export function syncSheetEventsIntoStore(
  store: StoreSchema,
  sheetEvents: ParsedSheetEvent[],
  options: { strategy?: 'mirror-sheet' | 'merge'; replaceAll?: boolean } = {},
): { added: number; updated: number; removed: number; total: number } {
  const strategy = options.strategy || store.googleSheets.syncStrategy || 'mirror-sheet'
  const replaceAll = Boolean(options.replaceAll)
  const now = new Date().toISOString()

  const existingByKey = new Map<string, TrainingEvent>()
  for (const ev of store.events) {
    if (ev.sheetRowKey) existingByKey.set(ev.sheetRowKey.toLowerCase(), ev)
    if (ev.kodeRekap) existingByKey.set(ev.kodeRekap.toLowerCase(), ev)
    if (ev.regNumber) existingByKey.set(ev.regNumber.toLowerCase(), ev)
  }

  let added = 0
  let updated = 0
  let removed = 0

  const incomingKeys = new Set<string>()
  const nextSheetEvents: TrainingEvent[] = []

  for (const row of sheetEvents) {
    const keyLower = row.sheetRowKey.toLowerCase()
    const regLower = row.regNumber.toLowerCase()
    incomingKeys.add(keyLower)
    if (regLower) incomingKeys.add(regLower)

    const prev =
      existingByKey.get(keyLower) ||
      (regLower ? existingByKey.get(regLower) : undefined)

    if (prev) {
      // Preserve admin custom enrichments (bannerImage, custom price, custom venue/time if set)
      const isGenericLoc =
        !row.location ||
        row.location.startsWith('Yogyakarta (Klasikal') ||
        row.location.startsWith('Hybrid (LMS Plataran')
      const keepPrevLoc =
        isGenericLoc &&
        prev.location &&
        !prev.location.startsWith('Yogyakarta (Klasikal') &&
        !prev.location.startsWith('Hybrid (LMS Plataran')

      const updatedEv: TrainingEvent = {
        ...prev,
        title: row.title,
        category: row.category,
        status: row.status,
        participantType: row.participantType,
        format: row.format,
        startDate: row.startDate,
        endDate: row.endDate,
        startTime: prev.startTime || row.startTime,
        endTime: prev.endTime || row.endTime,
        location: keepPrevLoc ? prev.location : row.location,
        partner: row.partner,
        quota: row.quota,
        registeredCount: row.lmsParticipants > 0 ? row.lmsParticipants : row.lmsRegistered,
        skpInfo: row.skpInfo,
        summary: prev.summary && prev.summary.length > row.summary.length ? prev.summary : row.summary,
        description: prev.description && prev.description.length > row.description.length ? prev.description : row.description,
        featured: row.status === 'scheduled' || row.status === 'in-progress' ? true : prev.featured && row.status !== 'completed',
        source: 'google-sheets',
        kodeRekap: row.kodeRekap,
        regNumber: row.regNumber || prev.regNumber,
        activityType: row.activityType,
        jplJep: row.jplJep,
        materialType: row.materialType,
        lmsRegistered: row.lmsRegistered,
        lmsParticipants: row.lmsParticipants,
        lmsStatus: row.lmsStatus,
        driveFolderUrl: row.driveFolderUrl || prev.driveFolderUrl,
        sheetRowKey: row.sheetRowKey,
        updatedAt: now,
      }
      nextSheetEvents.push(updatedEv)
      updated++
    } else {
      const codeSlug = slugify(row.kodeRekap) || `row-${Date.now().toString(36)}`
      const id = `evt-sheet-${codeSlug}`
      const newEv: TrainingEvent = {
        id,
        slug: `${slugify(row.title).slice(0, 64)}-${codeSlug}`,
        title: row.title,
        category: row.category,
        status: row.status,
        participantType: row.participantType,
        format: row.format,
        startDate: row.startDate,
        endDate: row.endDate,
        startTime: row.startTime,
        endTime: row.endTime,
        timezone: 'Asia/Jakarta',
        location: row.location,
        partner: row.partner,
        price: 0,
        quota: row.quota,
        registeredCount: row.lmsParticipants > 0 ? row.lmsParticipants : row.lmsRegistered,
        skpInfo: row.skpInfo,
        summary: row.summary,
        description: row.description,
        featured: row.status === 'scheduled' || row.status === 'in-progress',
        published: true,
        source: 'google-sheets',
        kodeRekap: row.kodeRekap,
        regNumber: row.regNumber || undefined,
        activityType: row.activityType,
        jplJep: row.jplJep,
        materialType: row.materialType,
        lmsRegistered: row.lmsRegistered,
        lmsParticipants: row.lmsParticipants,
        lmsStatus: row.lmsStatus,
        driveFolderUrl: row.driveFolderUrl,
        sheetRowKey: row.sheetRowKey,
        createdAt: now,
        updatedAt: now,
      }
      nextSheetEvents.push(newEv)
      added++
    }
  }

  if (replaceAll) {
    removed = Math.max(0, store.events.length - updated)
    store.events = nextSheetEvents
  } else {
    const preserved: TrainingEvent[] = []
    for (const ev of store.events) {
      const k1 = (ev.sheetRowKey || ev.kodeRekap || '').toLowerCase()
      const k2 = (ev.regNumber || '').toLowerCase()
      const matched = (k1 && incomingKeys.has(k1)) || (k2 && incomingKeys.has(k2))
      if (matched) continue

      if (strategy === 'mirror-sheet' && ev.source === 'google-sheets') {
        removed++
        continue
      }
      preserved.push(ev)
    }
    store.events = [...preserved, ...nextSheetEvents]
  }

  store.events.sort((a, b) => a.startDate.localeCompare(b.startDate))

  return { added, updated, removed, total: sheetEvents.length }
}

export function verifyWebhookSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false
  const a = Buffer.from(provided.trim(), 'utf8')
  const b = Buffer.from(expected.trim(), 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

export function buildAppsScriptTemplate(siteUrl: string, sheetName: string, webhookSecret: string): string {
  const cleanSite = siteUrl.replace(/\/$/, '')
  return `/**
 * Eduverse Health — Live Bridge Google Sheets <-> Nuxt 4 Calendar
 * Spreadsheet: Rekap Kegiatan & Arsip Eduverse 2026-2027
 * Tab: ${sheetName}
 *
 * Cara pasang (1 menit, spreadsheet tetap 100% PRIVAT):
 * 1. Di Google Spreadsheet, klik Extensions -> Apps Script.
 * 2. Hapus isi default, tempel seluruh kode ini, lalu klik Save.
 * 3. Untuk mode PULL (Website menarik data dari Sheet privat):
 *    Klik Deploy -> New deployment -> Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 *    Salin URL /exec lalu tempel di Admin Website -> Tab Google Sheets Sync.
 * 4. Untuk mode PUSH Real-Time (Edit di Sheet langsung update Website):
 *    Jalankan menu "Eduverse Calendar -> Sinkronkan ke Website Sekarang"
 *    atau pasang Trigger onEdit / Time-driven ke fungsi syncEduverseCalendarToWebsite.
 */

const EDUVERSE_CONFIG = {
  SHEET_NAME: '${sheetName.replace(/'/g, "\\'")}',
  WEBHOOK_URL: '${cleanSite}/api/webhooks/google-sheets',
  SYNC_SECRET: '${webhookSecret.replace(/'/g, "\\'")}',
  SPREADSHEET_NAME: 'Rekap Kegiatan & Arsip Eduverse 2026-2027',
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Eduverse Calendar')
    .addItem('Sinkronkan ke Website Sekarang', 'syncEduverseCalendarToWebsite')
    .addToUi();
}

function readSheetValues_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(EDUVERSE_CONFIG.SHEET_NAME);
  if (!sheet) {
    throw new Error('Tab "' + EDUVERSE_CONFIG.SHEET_NAME + '" tidak ditemukan.');
  }
  const lastRow = sheet.getLastRow();
  const lastCol = Math.max(sheet.getLastColumn(), 35);
  if (lastRow < 5) return [];

  const range = sheet.getRange(1, 1, lastRow, lastCol);
  const displayValues = range.getDisplayValues();
  const rawValues = range.getValues();

  // Normalize Date objects to ISO YYYY-MM-DD while preserving display text for other columns
  return displayValues.map(function (row, rIdx) {
    return row.map(function (cell, cIdx) {
      const raw = rawValues[rIdx][cIdx];
      if (raw instanceof Date && !isNaN(raw.getTime())) {
        return Utilities.formatDate(raw, 'Asia/Jakarta', 'yyyy-MM-dd');
      }
      return cell;
    });
  });
}

// Mode PULL: dipanggil oleh Nuxt 4 server (spreadsheet tetap privat)
function doGet(e) {
  const provided = (e && e.parameter && e.parameter.secret) ? String(e.parameter.secret) : '';
  if (EDUVERSE_CONFIG.SYNC_SECRET && provided !== EDUVERSE_CONFIG.SYNC_SECRET) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: 'Unauthorized: sync secret tidak cocok.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const values = readSheetValues_();
  const payload = {
    ok: true,
    spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
    spreadsheetName: EDUVERSE_CONFIG.SPREADSHEET_NAME,
    sheetName: EDUVERSE_CONFIG.SHEET_NAME,
    generatedAt: new Date().toISOString(),
    values: values,
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

// Mode PUSH: kirim langsung dari Google Sheets ke Website Nuxt 4
function syncEduverseCalendarToWebsite() {
  const values = readSheetValues_();
  const response = UrlFetchApp.fetch(EDUVERSE_CONFIG.WEBHOOK_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-eduverse-sync-secret': EDUVERSE_CONFIG.SYNC_SECRET,
    },
    payload: JSON.stringify({
      spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
      spreadsheetName: EDUVERSE_CONFIG.SPREADSHEET_NAME,
      sheetName: EDUVERSE_CONFIG.SHEET_NAME,
      strategy: 'mirror-sheet',
      values: values,
    }),
    muteHttpExceptions: true,
  });

  const code = response.getResponseCode();
  const text = response.getContentText();
  if (code >= 200 && code < 300) {
    const res = JSON.parse(text);
    SpreadsheetApp.getActiveSpreadsheet().toast(
      'Berhasil sinkronisasi ' + (res.total || 0) + ' kegiatan (baru: ' + (res.added || 0) + ', update: ' + (res.updated || 0) + ').',
      'Eduverse Calendar Sync',
      6
    );
  } else {
    throw new Error('Gagal sinkronisasi (HTTP ' + code + '): ' + text);
  }
}
`
}

let inFlightAutoSync: Promise<void> | null = null

/**
 * Non-blocking TTL auto-sync check: if an active pull source (Apps Script / Published CSV / API Key)
 * is configured and autoSyncMinutes has elapsed, refreshes events in the background.
 */
export function maybeAutoSyncGoogleSheets(): void {
  if (inFlightAutoSync) return
  inFlightAutoSync = (async () => {
    try {
      const store = await readStore()
      const cfg = store.googleSheets
      if (!cfg.enabled || cfg.autoSyncMinutes <= 0) return
      const hasPullSource =
        (cfg.mode === 'apps-script' && Boolean(cfg.appsScriptUrl.trim())) ||
        (cfg.mode === 'csv-url' && Boolean(cfg.csvUrl.trim())) ||
        (cfg.mode === 'api-key' && Boolean(cfg.apiKey.trim() && cfg.spreadsheetId.trim()))
      if (!hasPullSource) return

      const lastMs = cfg.lastSyncedAt ? Date.parse(cfg.lastSyncedAt) : 0
      const intervalMs = cfg.autoSyncMinutes * 60_000
      if (Date.now() - lastMs < intervalMs) return

      const { sourceLabel, events } = await fetchEventsFromGoogleSheets(cfg)
      if (events.length === 0) return

      await updateStore((s) => {
        const merged = syncSheetEventsIntoStore(s, events, { strategy: s.googleSheets.syncStrategy })
        s.googleSheets.lastSyncedAt = new Date().toISOString()
        s.googleSheets.lastSyncStatus = 'success'
        s.googleSheets.lastSyncCount = merged.total
        s.googleSheets.lastSyncMessage = `Auto-sync berhasil dari "${sourceLabel}": ${merged.total} kegiatan (${merged.added} baru, ${merged.updated} diperbarui, ${merged.removed} dihapus).`
      })
    } catch {
      // Silent background retry on next TTL window; manual sync in /admin shows detailed error
    } finally {
      inFlightAutoSync = null
    }
  })()
}

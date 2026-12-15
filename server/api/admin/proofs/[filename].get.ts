import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { PRIVATE_PROOFS_DIR } from '../../../utils/registrations'

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
}

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const rawName = getRouterParam(event, 'filename') || ''
  if (!/^[a-zA-Z0-9._-]+$/.test(rawName) || rawName.includes('..')) {
    throw createError({ statusCode: 400, statusMessage: 'Nama file bukti transfer tidak valid.' })
  }

  const ext = rawName.split('.').pop()?.toLowerCase() || ''
  const mime = MIME_BY_EXT[ext]
  if (!mime) {
    throw createError({ statusCode: 400, statusMessage: 'Ekstensi file tidak didukung.' })
  }

  const fullPath = path.join(PRIVATE_PROOFS_DIR, rawName)
  try {
    const data = await readFile(fullPath)
    setHeader(event, 'Content-Type', mime)
    setHeader(event, 'Cache-Control', 'private, no-store, max-age=0')
    setHeader(event, 'Content-Disposition', `inline; filename="${rawName}"`)
    return data
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'File bukti transfer tidak ditemukan.' })
  }
})

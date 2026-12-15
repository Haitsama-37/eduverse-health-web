import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, getRouterParam, setHeader } from 'h3'

const UPLOADS_DIR = path.resolve(process.cwd(), 'server', 'data', 'uploads')

const MIME_MAP: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

export default defineEventHandler(async (event) => {
  const raw = getRouterParam(event, 'filename') || ''
  const safeName = path.basename(raw)
  if (!safeName || safeName !== raw || !/^[a-z0-9._-]+$/i.test(safeName)) {
    throw createError({ statusCode: 400, statusMessage: 'Nama file tidak valid.' })
  }

  const ext = path.extname(safeName).toLowerCase()
  const mime = MIME_MAP[ext]
  if (!mime) {
    throw createError({ statusCode: 400, statusMessage: 'Format file tidak didukung.' })
  }

  const fullPath = path.join(UPLOADS_DIR, safeName)
  try {
    const buf = await readFile(fullPath)
    setHeader(event, 'Content-Type', mime)
    setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
    return buf
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'File gambar tidak ditemukan.' })
  }
})

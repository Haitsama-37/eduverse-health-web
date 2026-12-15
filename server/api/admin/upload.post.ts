import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, readMultipartFormData } from 'h3'
import { requireAdmin } from '../../utils/auth'

const UPLOADS_DIR = path.resolve(process.cwd(), 'server', 'data', 'uploads')
const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

function detectImageExt(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: '.png', mime: 'image/png' }
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' }
  }
  // WEBP (RIFF....WEBP)
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' }
  }
  return null
}

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const parts = await readMultipartFormData(event)
  const filePart = parts?.find(p => p.name === 'file' && p.data && p.data.length > 0)
  if (!filePart) {
    throw createError({ statusCode: 400, statusMessage: 'File gambar wajib disertakan (field "file").' })
  }

  if (filePart.data.length > MAX_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'Ukuran gambar maksimal 5 MB.' })
  }

  const detected = detectImageExt(filePart.data)
  if (!detected) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Format gambar harus PNG, JPG/JPEG, atau WebP yang valid.',
    })
  }

  const baseRaw = (filePart.filename || 'asset')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'asset'

  const filename = `${baseRaw}-${Date.now().toString(36)}${detected.ext}`
  await mkdir(UPLOADS_DIR, { recursive: true })
  await writeFile(path.join(UPLOADS_DIR, filename), filePart.data)

  return {
    success: true,
    filename,
    mime: detected.mime,
    size: filePart.data.length,
    url: `/api/uploads/${filename}`,
  }
})

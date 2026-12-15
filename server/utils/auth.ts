import { createHmac, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'
import { createError, deleteCookie, getCookie, setCookie } from 'h3'

const COOKIE_NAME = 'eduverse_admin_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

interface SessionPayload {
  email: string
  exp: number
}

function getSecret(): string {
  const config = useRuntimeConfig()
  return String(config.sessionSecret || 'eduverse-dev-secret-key')
}

function sign(data: string): string {
  return createHmac('sha256', getSecret()).update(data).digest('base64url')
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const config = useRuntimeConfig()
  const expectedEmail = String(config.adminEmail || 'admin@eduversehealth.id').trim().toLowerCase()
  const expectedPass = String(config.adminPassword || 'Eduverse2026!')
  return safeEqual(email.trim().toLowerCase(), expectedEmail) && safeEqual(password, expectedPass)
}

export function createAdminSession(event: H3Event, email: string): void {
  const payload: SessionPayload = {
    email: email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const signature = sign(encoded)
  const token = `${encoded}.${signature}`

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export function clearAdminSession(event: H3Event): void {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

export function getAdminSession(event: H3Event): SessionPayload | null {
  const token = getCookie(event, COOKIE_NAME)
  if (!token || !token.includes('.')) return null

  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null

  const expectedSig = sign(encoded)
  if (!safeEqual(signature, expectedSig)) return null

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload
    if (!payload.email || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

export function requireAdmin(event: H3Event): SessionPayload {
  const session = getAdminSession(event)
  if (!session) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Sesi admin tidak valid atau sudah berakhir. Silakan login kembali.',
    })
  }
  return session
}

import { createError, defineEventHandler, readBody } from 'h3'
import { loginInputSchema } from '#shared/schemas/validation'
import { createAdminSession, verifyAdminCredentials } from '../../../utils/auth'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const parsed = loginInputSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Email dan password wajib diisi.',
    })
  }

  const { email, password } = parsed.data
  if (!verifyAdminCredentials(email, password)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Email atau password admin salah.',
    })
  }

  createAdminSession(event, email)
  return {
    authenticated: true,
    email: email.trim().toLowerCase(),
  }
})

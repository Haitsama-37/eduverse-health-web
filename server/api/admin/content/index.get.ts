import { defineEventHandler } from 'h3'
import { requireAdmin } from '../../../utils/auth'
import { readStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const store = await readStore()
  return {
    content: store.cms,
  }
})

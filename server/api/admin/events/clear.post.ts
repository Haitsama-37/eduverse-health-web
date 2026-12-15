import { defineEventHandler, readBody } from 'h3'
import { SEED_TRAINING_EVENTS } from '#shared/data/eduverseContent'
import { requireAdmin } from '../../../utils/auth'
import { updateStore } from '../../../utils/store'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = (await readBody(event).catch(() => ({}))) as { action?: 'clear-all' | 'restore-sheet-seed' }
  const action = body.action || 'clear-all'

  const result = await updateStore((store) => {
    if (action === 'restore-sheet-seed') {
      store.events = structuredClone(SEED_TRAINING_EVENTS)
      store.googleSheets.lastSyncedAt = new Date().toISOString()
      store.googleSheets.lastSyncStatus = 'success'
      store.googleSheets.lastSyncCount = store.events.length
      store.googleSheets.lastSyncMessage = `Dipulihkan ke snapshot resmi Google Spreadsheet (${store.events.length} kegiatan SIAKPEL).`
      return { count: store.events.length, action }
    }

    const removed = store.events.length
    store.events = []
    return { removed, count: 0, action }
  })

  return { success: true, ...result }
})

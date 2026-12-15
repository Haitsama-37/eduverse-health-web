import { defineEventHandler } from 'h3'
import { readStore } from '../../utils/store'

export default defineEventHandler(async () => {
  const store = await readStore()
  const cms = store.cms
  return {
    content: {
      ...cms,
      programs: cms.programs.filter(p => p.published !== false),
      news: cms.news.filter(n => n.published !== false),
    },
  }
})

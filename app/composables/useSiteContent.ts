import { computed } from 'vue'
import type { SiteContentData } from '#shared/types/eduverse'
import { buildDefaultSiteContent } from '#shared/data/defaultSiteContent'

export function useSiteContent() {
  const fetchRes = useFetch<{ content: SiteContentData }>('/api/content', {
    key: 'eduverse-site-content',
    default: () => ({ content: buildDefaultSiteContent() }),
  })

  const content = computed<SiteContentData>(
    () => fetchRes.data.value?.content || buildDefaultSiteContent(),
  )

  const whatsappHref = computed(() => {
    const info = content.value.siteInfo
    const digits = (info.whatsappNumber || '6285786344033').replace(/[^0-9]/g, '')
    const msg = encodeURIComponent(info.whatsappText || 'Halo Eduverse Health')
    return `https://wa.me/${digits}?text=${msg}`
  })

  const phoneHref = computed(() => {
    const digits = (content.value.siteInfo.phoneDisplay || '+6285786344033').replace(/[^0-9+]/g, '')
    return `tel:${digits}`
  })

  return {
    content,
    whatsappHref,
    phoneHref,
    pending: fetchRes.pending,
    refresh: fetchRes.refresh,
    ready: fetchRes,
  }
}

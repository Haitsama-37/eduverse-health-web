<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, Calendar } from 'lucide-vue-next'

const route = useRoute()
const { content, ready } = useSiteContent()
await ready

const article = computed(() => content.value.news.find(a => a.slug === route.params.slug))

if (!article.value) {
  throw createError({ statusCode: 404, statusMessage: 'Artikel tidak ditemukan.' })
}

const others = computed(() => content.value.news.filter(a => a.slug !== article.value?.slug))

useSeoMeta({
  title: () => `${article.value?.title || 'News'} — ${content.value.siteInfo.brandName}`,
  description: () => article.value?.excerpt || '',
})
</script>

<template>
  <article v-if="article" class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
    <NuxtLink
      to="/news"
      class="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-500 hover:text-[#0374C4]"
    >
      <ArrowLeft class="h-3.5 w-3.5" />
      Kembali ke Semua Berita
    </NuxtLink>

    <div class="mt-6">
      <div class="flex flex-wrap items-center gap-3 font-mono text-xs">
        <span class="rounded bg-[#EEF7FE] px-2.5 py-0.5 font-semibold text-[#0374C4]">
          {{ article.category }}
        </span>
        <span class="inline-flex items-center gap-1.5 text-slate-500">
          <Calendar class="h-3.5 w-3.5" />
          {{ article.dateLabel }}
        </span>
        <span class="text-slate-400">· {{ article.author }}</span>
      </div>

      <h1 class="mt-4 text-3xl font-extrabold leading-tight tracking-[-0.025em] text-[#0B1829] sm:text-4xl">
        {{ article.title }}
      </h1>
    </div>

    <div class="mt-8 overflow-hidden rounded-xl border hairline bg-slate-100">
      <img :src="article.image" :alt="article.title" class="h-auto w-full object-contain" />
    </div>

    <div class="mt-8 space-y-5 text-base leading-relaxed text-slate-700">
      <p v-for="para in article.paragraphs" :key="para">{{ para }}</p>
    </div>

    <div v-if="others.length" class="mt-14 border-t hairline pt-10">
      <h2 class="text-lg font-bold text-[#0B1829]">Berita Lainnya</h2>
      <div class="mt-5 grid gap-5 sm:grid-cols-2">
        <NuxtLink
          v-for="item in others.slice(0, 4)"
          :key="item.slug"
          :to="`/news/${item.slug}`"
          class="card-swiss p-4"
        >
          <p class="font-mono text-[10px] font-semibold text-[#0374C4]">{{ item.dateLabel }}</p>
          <h3 class="mt-1.5 text-sm font-bold leading-snug text-[#0B1829] hover:text-[#0374C4]">
            {{ item.title }}
          </h3>
        </NuxtLink>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'

const { content, ready } = useSiteContent()
await ready

useSeoMeta({
  title: () => `News & Publikasi — ${content.value.siteInfo.brandName}`,
  description: 'Berita terbaru, kerja sama strategis rumah sakit, dan pencapaian Eduverse Health Institute & Training Center.',
})
</script>

<template>
  <div>
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <span class="eyebrow">News &amp; Publications</span>
        <h1 class="mt-3 text-3xl font-bold tracking-[-0.02em] text-[#232323] sm:text-4xl">
          Berita &amp; Kolaborasi
          <span class="text-[#068FED]">{{ content.siteInfo.brandName }}</span>
        </h1>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div class="grid gap-8 md:grid-cols-3">
        <NuxtLink
          v-for="article in content.news"
          :key="article.slug"
          :to="`/news/${article.slug}`"
          class="card-swiss group flex flex-col overflow-hidden"
        >
          <div class="aspect-[800/560] w-full overflow-hidden border-b hairline bg-slate-100">
            <img
              :src="article.image"
              :alt="article.title"
              class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              width="800"
              height="560"
              loading="lazy"
            />
          </div>
          <div class="flex flex-1 flex-col p-6">
            <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
              <span class="font-semibold text-[#0374C4]">{{ article.category }}</span>
              <span class="text-slate-400">{{ article.dateLabel }}</span>
            </div>
            <h2 class="mt-3 text-lg font-bold leading-snug text-[#0B1829] group-hover:text-[#0374C4]">
              {{ article.title }}
            </h2>
            <p class="mt-2.5 flex-1 text-sm leading-relaxed text-slate-600">
              {{ article.excerpt }}
            </p>
            <span class="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1829] group-hover:text-[#0374C4]">
              Baca Selengkapnya
              <ArrowRight class="h-3.5 w-3.5" />
            </span>
          </div>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

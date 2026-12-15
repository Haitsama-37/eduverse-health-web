<script setup lang="ts">
const { content, ready } = useSiteContent()
await ready

useSeoMeta({
  title: () => `Privacy Policy — ${content.value.siteInfo.brandName}`,
  description: 'Kebijakan privasi dan perlindungan data peserta pelatihan Eduverse Health Institute & Training Center.',
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
    <span class="eyebrow">Legal · Kebijakan Privasi</span>
    <h1 class="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[#0B1829] sm:text-4xl">
      Privacy Policy
    </h1>
    <div class="mt-8 space-y-6 rounded-xl border hairline bg-white p-6 text-sm leading-relaxed text-slate-600 sm:p-8">
      <p>{{ content.legal.privacyIntro }}</p>
      <div v-for="sec in content.legal.privacySections" :key="sec.title">
        <h2 class="text-base font-bold text-[#0B1829]">{{ sec.title }}</h2>
        <p v-for="item in sec.items" :key="item" class="mt-2">{{ item }}</p>
      </div>
    </div>
  </div>
</template>

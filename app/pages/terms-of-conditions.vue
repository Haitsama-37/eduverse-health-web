<script setup lang="ts">
const { content, ready } = useSiteContent()
await ready

useSeoMeta({
  title: () => `Terms of Conditions — ${content.value.siteInfo.brandName}`,
  description: 'Syarat dan ketentuan layanan pelatihan dan produk Eduverse Health Institute & Training Center.',
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
    <span class="eyebrow">Legal · Syarat &amp; Ketentuan</span>
    <h1 class="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[#0B1829] sm:text-4xl">
      Terms of Conditions
    </h1>
    <p class="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
      {{ content.legal.termsIntro }}
    </p>

    <div class="mt-10 space-y-6">
      <section
        v-for="(sec, idx) in content.legal.termsSections"
        :key="sec.title"
        class="rounded-xl border hairline bg-white p-6"
      >
        <h2 class="flex items-center gap-2.5 text-lg font-bold text-[#0B1829]">
          <span class="font-mono text-xs font-bold text-[#068FED]">{{ String(idx + 1).padStart(2, '0') }}</span>
          {{ sec.title }}
        </h2>
        <ul class="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
          <li v-for="item in sec.items" :key="item" class="flex items-start gap-2">
            <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#068FED]" />
            <span>{{ item }}</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

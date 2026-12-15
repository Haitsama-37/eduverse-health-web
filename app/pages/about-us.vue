<script setup lang="ts">
import { ArrowRight, Award, CheckCircle2, Compass, Layers, Target } from 'lucide-vue-next'

const { content, ready } = useSiteContent()
await ready
const { open: openRegister } = useRegistrationModal()

useSeoMeta({
  title: () => `About Us — ${content.value.siteInfo.fullTitle}`,
  description: () => content.value.about.subheadline,
})
</script>

<template>
  <div>
    <!-- Hero (Exact 800/950 portrait image frame — ZERO cropping) -->
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="min-w-0 lg:col-span-7">
            <span class="eyebrow">Organization · About Us</span>
            <h1 class="mt-4 text-3xl font-bold leading-[1.16] tracking-[-0.02em] text-[#232323] sm:text-5xl">
              {{ content.about.headline }}
            </h1>
            <p class="mt-5 max-w-2xl text-sm leading-relaxed text-[#54595F] sm:text-base">
              {{ content.about.subheadline }}
            </p>
            <div class="mt-6 inline-flex items-center gap-3 rounded-lg border border-[#E9D1AF] bg-[#FBF6EE] px-4 py-2.5">
              <Award class="h-5 w-5 shrink-0 text-[#8A5E26]" />
              <div class="text-xs">
                <p class="font-heading font-bold text-[#232323]">{{ content.siteInfo.accreditationLabel }}</p>
                <p class="text-[11px] text-[#6F4C1E]">No. {{ content.siteInfo.accreditationNumber }}</p>
              </div>
            </div>
          </div>

          <div class="min-w-0 lg:col-span-5">
            <div class="mx-auto max-w-[400px] overflow-hidden rounded-xl border hairline bg-[#F2F6FA] shadow-xs">
              <div class="aspect-[800/950] w-full overflow-hidden">
                <img
                  :src="content.about.heroImage"
                  :alt="content.siteInfo.fullTitle"
                  class="h-full w-full object-contain"
                  width="800"
                  height="950"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Who We Are + Exact 1000/572 Gallery Images -->
    <section class="border-b hairline bg-[#FAFBFD]">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="grid gap-10 lg:grid-cols-12">
          <div class="lg:col-span-4">
            <span class="eyebrow">Who We Are</span>
            <h2 class="mt-3 text-2xl font-bold text-[#232323] sm:text-3xl">
              {{ content.siteInfo.fullTitle }}
            </h2>
          </div>
          <div class="space-y-4 text-sm leading-relaxed text-[#54595F] sm:text-base lg:col-span-8">
            <p v-for="para in content.about.whoWeAre" :key="para">{{ para }}</p>
          </div>
        </div>

        <div v-if="content.about.galleryImages.length" class="mt-12 grid gap-5 sm:grid-cols-2">
          <div
            v-for="(imgUrl, idx) in content.about.galleryImages"
            :key="`${imgUrl}-${idx}`"
            class="aspect-[1000/572] overflow-hidden rounded-xl border hairline bg-white"
          >
            <img
              :src="imgUrl"
              :alt="`Dokumentasi kegiatan pelatihan ${content.siteInfo.brandName} ${idx + 1}`"
              class="h-full w-full object-contain"
              width="1000"
              height="572"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Methodology -->
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="max-w-2xl">
          <span class="eyebrow">Our Methodology</span>
          <h2 class="mt-3 text-2xl font-bold text-[#232323] sm:text-3xl">Pendekatan Omni-Learning</h2>
          <p class="mt-3 text-sm leading-relaxed text-[#54595F] sm:text-base">
            {{ content.about.methodologyIntro }}
          </p>
        </div>

        <div class="mt-10 grid gap-6 md:grid-cols-3">
          <div
            v-for="(m, idx) in content.about.methodologies"
            :key="m.title"
            class="card-swiss p-6"
          >
            <span class="font-heading text-sm font-bold text-[#068FED]">0{{ idx + 1 }}</span>
            <h3 class="mt-3 text-lg font-bold text-[#232323]">{{ m.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-[#54595F]">{{ m.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Vision & Mission -->
    <section class="border-b hairline bg-[#0B1829] text-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="grid gap-10 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <span class="font-heading text-xs font-semibold uppercase tracking-[0.12em] text-[#7CC4FA]">
              Vision
            </span>
            <div class="mt-3 flex items-center gap-2">
              <Compass class="h-5 w-5 text-[#068FED]" />
              <h2 class="text-2xl font-bold">Visi Kami</h2>
            </div>
            <p class="mt-4 font-heading text-xl font-medium leading-relaxed text-slate-100 sm:text-2xl">
              “{{ content.about.vision }}”
            </p>
          </div>

          <div class="lg:col-span-7">
            <span class="font-heading text-xs font-semibold uppercase tracking-[0.12em] text-[#7CC4FA]">
              Mission
            </span>
            <div class="mt-3 flex items-center gap-2">
              <Target class="h-5 w-5 text-[#068FED]" />
              <h2 class="text-2xl font-bold">Misi Kami</h2>
            </div>
            <ul class="mt-5 space-y-3.5">
              <li
                v-for="mission in content.about.missions"
                :key="mission"
                class="flex items-start gap-3 rounded-lg border border-white/10 bg-white/5 p-4 text-sm leading-relaxed text-slate-200"
              >
                <CheckCircle2 class="mt-0.5 h-5 w-5 shrink-0 text-[#7CC4FA]" />
                <span>{{ mission }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- Our Scope -->
    <section class="border-b hairline bg-[#FAFBFD]">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div class="max-w-2xl">
          <span class="eyebrow">Our Scope</span>
          <h2 class="mt-3 text-2xl font-bold text-[#232323] sm:text-3xl">
            Layanan Kami Mencakup Spektrum Luas Dalam Ekosistem Kesehatan
          </h2>
        </div>

        <div class="mt-8 grid gap-6 md:grid-cols-3">
          <div v-for="sc in content.about.scopes" :key="sc.title" class="card-swiss p-6">
            <Layers class="h-5 w-5 text-[#068FED]" />
            <h3 class="mt-3 text-lg font-bold text-[#232323]">{{ sc.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-[#54595F]">{{ sc.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Leadership (Exact 800/950 portrait ratio) + Closing CTA -->
    <section class="bg-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div v-if="content.board.length">
          <span class="eyebrow">Leadership</span>
          <h2 class="mt-3 text-2xl font-bold text-[#232323] sm:text-3xl">Dewan Pimpinan &amp; Penasihat</h2>

          <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div v-for="m in content.board" :key="m.id || m.name" class="card-swiss overflow-hidden">
              <div class="aspect-[800/950] w-full overflow-hidden border-b hairline bg-[#F2F6FA]">
                <img :src="m.image" :alt="m.name" class="h-full w-full object-contain" width="800" height="950" loading="lazy" />
              </div>
              <div class="p-4">
                <p class="font-heading text-[10px] font-semibold uppercase tracking-wide text-[#068FED]">{{ m.role }}</p>
                <h3 class="mt-1 text-sm font-bold text-[#232323]">{{ m.name }}</h3>
                <p class="mt-0.5 text-xs text-[#54595F]">{{ m.institution }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-14 flex flex-col items-start justify-between gap-6 rounded-xl border hairline bg-[#F2F7FB] p-8 sm:flex-row sm:items-center">
          <div>
            <h3 class="text-2xl font-bold text-[#232323]">{{ content.about.ctaTitle }}</h3>
            <p class="mt-1.5 text-sm text-[#54595F]">
              {{ content.about.ctaSubtitle }}
            </p>
          </div>
          <div class="flex flex-wrap gap-3">
            <NuxtLink to="/schedule" class="btn-primary">
              Lihat Kalender Pelatihan
              <ArrowRight class="h-4 w-4" />
            </NuxtLink>
            <button
              type="button"
              class="btn-secondary"
              @click="openRegister({ eventTitle: `Konsultasi Program ${content.siteInfo.brandName}`, category: 'General Inquiry' })"
            >
              Hubungi Kami
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

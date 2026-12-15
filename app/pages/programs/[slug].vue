<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, Award, Building2, Calendar, Check, CheckCircle2, Layers, ShoppingBag } from 'lucide-vue-next'
import { formatIdr } from '#shared/utils/calendar'

const route = useRoute()
const { content, ready } = useSiteContent()
await ready
const { open: openRegister } = useRegistrationModal()
const { addItem: addToCart } = useCart()

const program = computed(() => content.value.programs.find(p => p.slug === route.params.slug))

if (!program.value) {
  throw createError({ statusCode: 404, statusMessage: 'Program tidak ditemukan.' })
}

const relatedPrograms = computed(() => content.value.programs.filter(p => p.slug !== program.value?.slug))

useSeoMeta({
  title: () => `${program.value?.title || 'Program'} — ${content.value.siteInfo.brandName}`,
  description: () => program.value?.shortDescription || '',
})
</script>

<template>
  <div v-if="program">
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
        <NuxtLink
          to="/programs"
          class="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-500 hover:text-[#0374C4]"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          Kembali ke Daftar Program
        </NuxtLink>

        <div class="mt-6 grid items-start gap-10 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <div class="mx-auto max-w-[440px] aspect-square overflow-hidden rounded-xl border hairline bg-[#0B2640]">
              <img :src="program.image" :alt="program.title" class="h-full w-full object-contain" width="600" height="600" />
            </div>
          </div>

          <div class="lg:col-span-7">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded bg-[#EEF7FE] px-2.5 py-1 font-mono text-[11px] font-bold text-[#0374C4]">
                {{ program.code }} · {{ program.category }}
              </span>
              <span class="rounded bg-[#FBF6EE] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#8A5E26]">
                {{ content.siteInfo.accreditationLabel }}
              </span>
            </div>

            <h1 class="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-[#0B1829] sm:text-4xl">
              {{ program.title }}
            </h1>

            <p class="mt-4 text-base leading-relaxed text-slate-600">
              {{ program.shortDescription }}
            </p>

            <div class="mt-6 grid gap-3 rounded-xl border hairline bg-[#FAFBFD] p-4 text-xs sm:grid-cols-3">
              <div class="flex items-start gap-2">
                <Calendar class="mt-0.5 h-4 w-4 text-[#068FED]" />
                <div>
                  <p class="font-mono text-[10px] uppercase text-slate-400">Periode</p>
                  <p class="mt-0.5 font-semibold text-[#0B1829]">{{ program.scheduleLabel }}</p>
                </div>
              </div>
              <div class="flex items-start gap-2">
                <Layers class="mt-0.5 h-4 w-4 text-[#068FED]" />
                <div>
                  <p class="font-mono text-[10px] uppercase text-slate-400">Metode</p>
                  <p class="mt-0.5 font-semibold text-[#0B1829]">{{ program.format }} Learning</p>
                </div>
              </div>
              <div class="flex items-start gap-2">
                <Building2 class="mt-0.5 h-4 w-4 text-[#068FED]" />
                <div>
                  <p class="font-mono text-[10px] uppercase text-slate-400">Mitra Klinis</p>
                  <p class="mt-0.5 font-semibold text-[#0B1829]">{{ program.partner }}</p>
                </div>
              </div>
            </div>

            <div v-if="program.benefits.length" class="mt-6">
              <p class="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                What Will Participants Get
              </p>
              <div class="mt-3 grid gap-2 sm:grid-cols-2">
                <div
                  v-for="b in program.benefits"
                  :key="b"
                  class="flex items-center gap-2 rounded-lg border hairline bg-white px-3.5 py-2.5 text-sm font-medium text-[#0B1829]"
                >
                  <CheckCircle2 class="h-4 w-4 shrink-0 text-[#068FED]" />
                  {{ b }}
                </div>
              </div>
            </div>

            <div class="mt-7 flex flex-wrap items-center justify-between gap-4 border-t hairline pt-6">
              <div>
                <p class="font-mono text-[11px] uppercase tracking-wider text-slate-400">Investasi Program</p>
                <p class="font-mono text-2xl font-extrabold tabular-nums text-[#0B1829] sm:text-3xl">
                  {{ formatIdr(program.price) }}
                </p>
              </div>
              <div class="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  class="btn-secondary"
                  @click="
                    addToCart({
                      key: `program:${program.slug}`,
                      type: 'program',
                      slug: program.slug,
                      title: program.title,
                      category: program.category,
                      scheduleLabel: program.scheduleLabel,
                      price: program.price,
                      image: program.image,
                    })
                  "
                >
                  <ShoppingBag class="h-4 w-4 text-[#068FED]" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  class="btn-primary !px-6"
                  @click="
                    openRegister({
                      eventTitle: program.title,
                      programSlug: program.slug,
                      category: program.category,
                      dateLabel: program.scheduleLabel,
                      price: program.price,
                    })
                  "
                >
                  Daftar Langsung
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="border-b hairline bg-[#FAFBFD]">
      <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div class="grid gap-10 lg:grid-cols-12">
          <div class="lg:col-span-5">
            <span class="eyebrow">Deskripsi Program</span>
            <h2 class="mt-3 text-2xl font-bold text-[#0B1829]">Tentang Sertifikasi Ini</h2>
            <p class="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              {{ program.fullDescription }}
            </p>
            <div class="mt-6 rounded-xl border hairline bg-white p-5">
              <div class="flex items-start gap-3">
                <Award class="mt-0.5 h-5 w-5 text-[#BF8C4C]" />
                <div class="text-xs leading-relaxed text-slate-600">
                  <p class="font-bold text-[#0B1829]">Standar Pelatihan Nasional</p>
                  <p class="mt-1">
                    Diselenggarakan oleh {{ content.siteInfo.fullTitle }} ({{ content.siteInfo.accreditationLabel }} No. {{ content.siteInfo.accreditationNumber }}).
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div class="lg:col-span-7">
            <span class="eyebrow">Topik Pembelajaran</span>
            <h2 class="mt-3 text-2xl font-bold text-[#0B1829]">Struktur Kurikulum &amp; Silabus</h2>

            <div class="mt-6 space-y-4">
              <div
                v-for="(mod, idx) in program.modules"
                :key="mod.title"
                class="rounded-xl border hairline bg-white p-6"
              >
                <div class="flex items-center gap-2.5">
                  <span class="rounded bg-[#EEF7FE] px-2 py-0.5 font-mono text-xs font-bold text-[#0374C4]">
                    0{{ idx + 1 }}
                  </span>
                  <h3 class="text-base font-bold text-[#0B1829]">{{ mod.title }}</h3>
                </div>
                <ul class="mt-4 grid gap-2 sm:grid-cols-2">
                  <li
                    v-for="topic in mod.topics"
                    :key="topic"
                    class="flex items-start gap-2 text-sm text-slate-600"
                  >
                    <Check class="mt-0.5 h-4 w-4 shrink-0 text-[#068FED]" />
                    <span>{{ topic }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section v-if="relatedPrograms.length" class="bg-white">
      <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 class="text-xl font-bold text-[#0B1829]">Program Sertifikasi Lainnya</h2>
        <div class="mt-6 grid gap-6 sm:grid-cols-3">
          <NuxtLink
            v-for="rel in relatedPrograms.slice(0, 3)"
            :key="rel.slug"
            :to="`/programs/${rel.slug}`"
            class="card-swiss group flex items-center gap-4 p-4"
          >
            <img :src="rel.image" :alt="rel.title" class="h-16 w-16 shrink-0 rounded-lg object-cover" loading="lazy" />
            <div>
              <p class="font-mono text-[10px] font-semibold text-[#0374C4]">{{ rel.code }}</p>
              <h3 class="text-sm font-bold text-[#0B1829] group-hover:text-[#0374C4]">{{ rel.title }}</h3>
              <p class="mt-0.5 font-mono text-xs text-slate-500">{{ formatIdr(rel.price) }}</p>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { Calendar, Check, ShoppingBag } from 'lucide-vue-next'
import { formatIdr } from '#shared/utils/calendar'

const { content, ready } = useSiteContent()
await ready
const { addItem: addToCart } = useCart()

useSeoMeta({
  title: () => `Program Pelatihan & Sertifikasi — ${content.value.siteInfo.brandName}`,
  description:
    'Daftar program sertifikasi unggulan Eduverse Health yang dikelola secara dinamis lengkap dengan kurikulum dan pendaftaran.',
})
</script>

<template>
  <div>
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <span class="eyebrow">Public Programs · Certification</span>
        <h1 class="mt-3 text-3xl font-bold tracking-[-0.02em] text-[#232323] sm:text-4xl">
          Program Sertifikasi &amp;
          <span class="text-[#068FED]">Pengembangan Kompetensi</span>
        </h1>
        <p class="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Program sertifikasi profesional tenaga kesehatan berstandar Kemenkes RI dengan metode Hybrid Learning, studi kasus klinis, dan sertifikat kompetensi resmi.
        </p>
      </div>
    </section>

    <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div class="grid gap-8 md:grid-cols-2">
        <article
          v-for="prog in content.programs"
          :key="prog.slug"
          class="card-swiss flex flex-col overflow-hidden sm:flex-row"
        >
          <NuxtLink
            :to="`/programs/${prog.slug}`"
            class="block aspect-square w-full shrink-0 overflow-hidden border-b hairline bg-[#0B2640] sm:w-56 sm:border-r sm:border-b-0"
          >
            <img
              :src="prog.image"
              :alt="prog.title"
              class="h-full w-full object-contain"
              width="600"
              height="600"
              loading="lazy"
            />
          </NuxtLink>
          <div class="flex flex-1 flex-col p-6">
            <div class="flex items-center justify-between gap-2">
              <span class="rounded bg-[#EEF7FE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0374C4]">
                {{ prog.code }} · {{ prog.format }}
              </span>
              <span class="font-mono text-[11px] text-slate-500">{{ prog.scheduleLabel }}</span>
            </div>

            <NuxtLink :to="`/programs/${prog.slug}`">
              <h2 class="mt-2.5 text-xl font-bold text-[#0B1829] hover:text-[#0374C4]">
                {{ prog.title }}
              </h2>
            </NuxtLink>

            <p class="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              {{ prog.shortDescription }}
            </p>

            <ul v-if="prog.benefits.length" class="mt-4 space-y-1.5 text-xs text-slate-600">
              <li v-for="b in prog.benefits" :key="b" class="flex items-center gap-1.5">
                <Check class="h-3.5 w-3.5 text-[#068FED]" />
                {{ b }}
              </li>
            </ul>

            <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
              <p class="font-mono text-lg font-bold tabular-nums text-[#0B1829]">
                {{ formatIdr(prog.price) }}
              </p>
              <div class="flex items-center gap-2">
                <NuxtLink :to="`/programs/${prog.slug}`" class="btn-secondary !py-1.5 !px-3 !text-xs">
                  Detail Silabus
                </NuxtLink>
                <button
                  type="button"
                  class="btn-primary !py-1.5 !px-3.5 !text-xs"
                  @click="
                    addToCart({
                      key: `program:${prog.slug}`,
                      type: 'program',
                      slug: prog.slug,
                      title: prog.title,
                      category: prog.category,
                      scheduleLabel: prog.scheduleLabel,
                      price: prog.price,
                      image: prog.image,
                    })
                  "
                >
                  <ShoppingBag class="h-3.5 w-3.5" />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <div class="mt-12 rounded-xl border hairline bg-white p-6 sm:flex sm:items-center sm:justify-between">
        <div>
          <h3 class="text-lg font-bold text-[#0B1829]">Mencari Workshop, Hospital Academy, atau BTCLS?</h3>
          <p class="mt-1 text-sm text-slate-600">
            Seluruh jadwal lengkap 2026–2027 tersedia pada Kalender Pelatihan Dinamis kami.
          </p>
        </div>
        <NuxtLink to="/schedule" class="btn-primary mt-4 sm:mt-0">
          <Calendar class="h-4 w-4" />
          Buka Kalender Pelatihan
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
} from 'lucide-vue-next'
import {
  buildGoogleCalendarTemplateUrl,
  formatDateRangeId,
  formatIdr,
} from '#shared/utils/calendar'
import type { TrainingEvent } from '#shared/types/eduverse'

const config = useRuntimeConfig()
const { content, whatsappHref, ready } = useSiteContent()
const { open: openRegister } = useRegistrationModal()
const { addItem: addToCart } = useCart()
const [, { data: eventsRes }] = await Promise.all([
  ready,
  useFetch('/api/events', { key: 'home-events' }),
])

useSeoMeta({
  title: () => `${content.value.siteInfo.brandName} — Institute and Training Center`,
  description: () => content.value.hero.description,
})

const allEvents = computed<TrainingEvent[]>(() => eventsRes.value?.events || [])
const featuredEvents = computed<TrainingEvent[]>(() => {
  const upcoming = allEvents.value.filter(
    e => e.status === 'scheduled' || e.status === 'in-progress' || e.status === 'planned',
  )
  if (upcoming.length) return upcoming.slice(0, 3)
  const f = allEvents.value.filter(e => e.featured)
  return f.length ? f.slice(0, 3) : allEvents.value.slice(-3).reverse()
})

// Hero Floating News Carousel (Matching original https://eduversehealth.id/)
const activeSlide = ref(0)
let slideTimer: ReturnType<typeof setInterval> | null = null

const heroNewsList = computed(() => content.value.news.slice(0, 5))
const currentNews = computed(() => heroNewsList.value[activeSlide.value] || heroNewsList.value[0] || null)

function nextNewsSlide() {
  if (!heroNewsList.value.length) return
  activeSlide.value = (activeSlide.value + 1) % heroNewsList.value.length
}

function prevNewsSlide() {
  if (!heroNewsList.value.length) return
  activeSlide.value = (activeSlide.value - 1 + heroNewsList.value.length) % heroNewsList.value.length
}

onMounted(() => {
  if (heroNewsList.value.length > 1) {
    slideTimer = setInterval(nextNewsSlide, 6000)
  }
})

onUnmounted(() => {
  if (slideTimer) clearInterval(slideTimer)
})

const openFaqIndex = ref<number>(0)

function toggleFaq(idx: number) {
  openFaqIndex.value = openFaqIndex.value === idx ? -1 : idx
}

function registerEvent(ev: TrainingEvent) {
  openRegister({
    eventId: ev.id,
    eventTitle: ev.title,
    programSlug: ev.programSlug,
    category: ev.category,
    dateLabel: formatDateRangeId(ev.startDate, ev.endDate),
    price: ev.price,
    eventObj: ev,
  })
}

function openCorporateInquiry() {
  openRegister({
    eventTitle: 'In-House Training & Corporate Partnership',
    category: 'Corporate / B2B',
  })
}
</script>

<template>
  <div>
    <!-- SECTION 1: FULL-BLEED HERO + FLOATING NEWS SLIDER (Exact match to https://eduversehealth.id/) -->
    <section class="relative overflow-hidden border-b border-slate-200 bg-[#EDF3F7]">
      <!-- Full-bleed atmospheric medical team background -->
      <img
        :src="content.hero.image"
        :alt="content.siteInfo.fullTitle"
        class="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        width="1600"
        height="916"
        fetchpriority="high"
      />
      <!-- Clean subtle left-to-right readability gradient (keeps medical team crisp & visible) -->
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/92 via-white/65 to-slate-900/20" />

      <div class="relative mx-auto flex min-h-[540px] max-w-7xl items-center px-4 py-14 sm:px-6 lg:min-h-[620px] lg:py-20">
        <div class="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-10">
          <!-- Left Hero Copy (Matches original EDUVERSE HEALTH + INSTITUTE and TRAINING CENTER + 2 buttons) -->
          <div class="min-w-0 lg:col-span-6">
            <div class="inline-flex flex-wrap items-center gap-2 rounded-md border border-[#068FED]/25 bg-white/90 px-3 py-1.5 backdrop-blur-xs">
              <Award class="h-3.5 w-3.5 shrink-0 text-[#068FED]" />
              <span class="font-heading text-[11px] font-semibold uppercase tracking-wide text-[#232323]">
                {{ content.siteInfo.accreditationLabel }}
              </span>
              <span class="text-slate-300">|</span>
              <span class="font-heading text-[11px] font-medium text-[#068FED]">
                {{ content.siteInfo.accreditationNumber }}
              </span>
            </div>

            <h1 class="mt-5 text-4xl font-bold uppercase leading-[1.08] tracking-[-0.02em] text-[#232323] sm:text-5xl lg:text-[3.5rem]">
              {{ content.hero.titlePrimary }}
            </h1>
            <p class="mt-2 font-heading text-lg font-semibold uppercase tracking-[0.02em] text-[#068FED] sm:text-2xl">
              {{ content.hero.titleAccent }}
            </p>

            <p class="mt-4 max-w-lg text-sm leading-relaxed text-[#3D434A] sm:text-[15px]">
              {{ content.hero.description }}
            </p>

            <div class="mt-7 flex flex-wrap items-center gap-4">
              <NuxtLink :to="content.hero.primaryCtaLink" class="btn-primary !px-6 !py-3 !text-xs uppercase tracking-wider">
                {{ content.hero.primaryCtaLabel }}
              </NuxtLink>
              <a
                :href="content.hero.secondaryCtaLink"
                class="inline-flex items-center gap-1.5 border-b-2 border-[#232323] pb-1 font-heading text-xs font-bold uppercase tracking-wider text-[#232323] transition-colors hover:border-[#068FED] hover:text-[#068FED]"
              >
                <Calendar class="h-3.5 w-3.5 text-[#068FED]" />
                {{ content.hero.secondaryCtaLabel }}
              </a>
            </div>
          </div>

          <!-- Right Floating Interactive News Slider Card (Exact match to original right-hand slider!) -->
          <div v-if="currentNews" class="min-w-0 lg:col-span-6">
            <div class="mx-auto max-w-[540px] overflow-hidden rounded-xl border border-white/80 bg-white shadow-xl shadow-slate-900/12">
              <!-- Exact 800/560 uncropped News Image -->
              <div class="relative aspect-[800/560] w-full overflow-hidden bg-slate-100">
                <img
                  :src="currentNews.image"
                  :alt="currentNews.title"
                  class="h-full w-full object-contain transition-opacity duration-300"
                  width="800"
                  height="560"
                />

                <!-- Clean Prev/Next controls -->
                <button
                  v-if="heroNewsList.length > 1"
                  type="button"
                  aria-label="Berita sebelumnya"
                  class="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#232323] shadow-sm transition-colors hover:bg-[#068FED] hover:text-white"
                  @click="prevNewsSlide"
                >
                  <ChevronLeft class="h-4 w-4" />
                </button>
                <button
                  v-if="heroNewsList.length > 1"
                  type="button"
                  aria-label="Berita berikutnya"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#232323] shadow-sm transition-colors hover:bg-[#068FED] hover:text-white"
                  @click="nextNewsSlide"
                >
                  <ChevronRight class="h-4 w-4" />
                </button>
              </div>

              <!-- Crisp News Info Strip BELOW image (zero text covering image!) -->
              <div class="border-t border-slate-100 bg-white p-5">
                <div class="flex items-center justify-between gap-2">
                  <span class="rounded bg-[#068FED] px-2.5 py-0.5 font-heading text-[10px] font-semibold uppercase tracking-wide text-white">
                    {{ currentNews.category }}
                  </span>
                  <span class="text-xs text-slate-400">{{ currentNews.dateLabel }}</span>
                </div>

                <NuxtLink :to="`/news/${currentNews.slug}`">
                  <h2 class="mt-2.5 line-clamp-2 text-base font-bold leading-snug text-[#232323] transition-colors hover:text-[#068FED]">
                    {{ currentNews.title }}
                  </h2>
                </NuxtLink>

                <div class="mt-4 flex items-center justify-between gap-3">
                  <NuxtLink
                    :to="`/news/${currentNews.slug}`"
                    class="inline-flex items-center gap-1.5 rounded-md bg-[#068FED] px-3.5 py-1.5 font-heading text-[11px] font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#0475C4]"
                  >
                    View More
                    <ArrowRight class="h-3.5 w-3.5" />
                  </NuxtLink>

                  <div class="flex items-center gap-3">
                    <div v-if="heroNewsList.length > 1" class="flex items-center gap-1.5">
                      <button
                        v-for="(item, idx) in heroNewsList"
                        :key="item.slug"
                        type="button"
                        :aria-label="`Slide ${idx + 1}`"
                        class="h-2 rounded-full transition-all"
                        :class="activeSlide === idx ? 'w-5 bg-[#068FED]' : 'w-2 bg-slate-300 hover:bg-slate-400'"
                        @click="activeSlide = idx"
                      />
                    </div>
                    <NuxtLink to="/news" class="font-heading text-[11px] font-semibold text-[#54595F] hover:text-[#068FED]">
                      Semua Berita
                    </NuxtLink>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 2: ABOUT US (Clean White Section, Exact 800/950 Building Image) -->
    <section class="border-b border-slate-100 bg-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div class="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div class="min-w-0 lg:col-span-5">
            <div class="mx-auto max-w-[440px] overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
              <div class="aspect-[800/950] w-full overflow-hidden bg-[#F2F6FA]">
                <img
                  :src="content.about.homeImage"
                  :alt="content.siteInfo.fullTitle"
                  class="h-full w-full object-contain"
                  width="800"
                  height="950"
                  loading="lazy"
                />
              </div>
              <div class="border-t border-slate-100 bg-[#FAFBFD] px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF7FE] text-[#068FED]">
                    <Award class="h-5 w-5" />
                  </div>
                  <div>
                    <p class="font-heading text-xs font-bold text-[#232323]">{{ content.siteInfo.accreditationLabel }}</p>
                    <p class="text-[11px] text-[#54595F]">Dirjen SDM Kesehatan · {{ content.siteInfo.accreditationNumber }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="min-w-0 lg:col-span-7">
            <span class="eyebrow">About Us</span>
            <h2 class="mt-3 text-2xl font-bold leading-tight text-[#232323] sm:text-4xl">
              {{ content.about.homeHeadline }}
              <span class="text-[#068FED]"> {{ content.about.homeHeadlineAccent }}</span>
            </h2>

            <p class="mt-5 text-sm leading-relaxed text-[#54595F] sm:text-base">
              {{ content.about.homeParagraph1 }}
            </p>
            <p v-if="content.about.homeParagraph2" class="mt-4 text-sm leading-relaxed text-[#54595F] sm:text-base">
              {{ content.about.homeParagraph2 }}
            </p>

            <!-- Compact 3 Omni-learning pillars -->
            <div v-if="content.about.methodologies.length" class="mt-7 grid gap-4 border-y border-slate-200/80 py-5 sm:grid-cols-3">
              <div
                v-for="(m, idx) in content.about.methodologies.slice(0, 3)"
                :key="m.title"
                :class="idx > 0 ? 'sm:border-l sm:border-slate-200/80 sm:pl-4' : ''"
              >
                <p class="font-heading text-sm font-semibold text-[#232323]">{{ m.title }}</p>
                <p class="mt-1 text-xs leading-relaxed text-[#767D86]">{{ m.description }}</p>
              </div>
            </div>

            <div class="mt-7 flex flex-wrap items-center gap-3">
              <NuxtLink to="/about-us" class="btn-primary !text-xs uppercase tracking-wider">
                About {{ content.siteInfo.brandName }}
                <ArrowRight class="h-4 w-4" />
              </NuxtLink>
              <a
                :href="whatsappHref"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary !text-xs"
              >
                <MessageCircle class="h-4 w-4 text-teal-600" />
                Konsultasi Program
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 3: OUR PUBLIC PROGRAMS + UPCOMING EVENTS (Original Soft Mint-Ice #F0F9F9 Background!) -->
    <section id="programs" class="border-b border-slate-200/70 bg-[#F0F9F9]">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <!-- Centered Header Matching Original -->
        <div class="mx-auto max-w-2xl text-center">
          <p class="font-heading text-xs font-semibold uppercase tracking-[0.14em] text-[#068FED]">
            Our Public Programs
          </p>
          <h2 class="mt-2 text-2xl font-bold text-[#232323] sm:text-4xl">
            Committed to Adding Skills and Improving Competencies
          </h2>
        </div>

        <!-- 4 Certification Cards (Exact 1:1 Uncropped Square Posters) -->
        <div v-if="content.programs.length" class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="prog in content.programs"
            :key="prog.slug"
            class="card-swiss group flex flex-col overflow-hidden"
          >
            <NuxtLink
              :to="`/programs/${prog.slug}`"
              class="block aspect-square w-full overflow-hidden border-b border-slate-100 bg-[#0B2640]"
            >
              <img
                :src="prog.image"
                :alt="prog.title"
                class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                width="600"
                height="600"
                loading="lazy"
              />
            </NuxtLink>

            <div class="flex flex-1 flex-col p-5">
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="rounded bg-[#EEF7FE] px-2 py-0.5 font-heading font-semibold text-[#068FED]">
                  {{ prog.code }} · {{ prog.category }}
                </span>
                <span class="text-slate-400">{{ prog.format }}</span>
              </div>

              <NuxtLink :to="`/programs/${prog.slug}`">
                <h3 class="mt-2.5 text-base font-bold leading-snug text-[#232323] transition-colors group-hover:text-[#068FED]">
                  {{ prog.title }}
                </h3>
              </NuxtLink>
              <p class="mt-0.5 text-xs text-slate-400">{{ prog.scheduleLabel }}</p>

              <p class="mt-2.5 line-clamp-3 flex-1 text-xs leading-relaxed text-[#54595F]">
                {{ prog.shortDescription }}
              </p>

              <div v-if="prog.benefits.length" class="mt-3.5 space-y-1 border-t border-slate-100 pt-3 text-[11px] text-[#54595F]">
                <p v-for="b in prog.benefits.slice(0, 2)" :key="b" class="flex items-center gap-1.5">
                  <Check class="h-3.5 w-3.5 shrink-0 text-[#068FED]" />
                  {{ b }}
                </p>
              </div>

              <div class="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-3.5">
                <div class="min-w-0">
                  <p class="text-[10px] font-medium uppercase tracking-wider text-slate-400">Investasi</p>
                  <p class="whitespace-nowrap font-heading text-sm font-bold tabular-nums text-[#232323]">
                    {{ formatIdr(prog.price) }}
                  </p>
                </div>
                <div class="flex items-center gap-1.5">
                  <NuxtLink
                    :to="`/programs/${prog.slug}`"
                    class="rounded-md border border-slate-200 px-2.5 py-1.5 font-heading text-xs font-semibold text-[#232323] hover:border-[#068FED] hover:text-[#068FED]"
                  >
                    Silabus
                  </NuxtLink>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-md bg-[#068FED] px-2.5 py-1.5 font-heading text-xs font-semibold text-white hover:bg-[#0475C4]"
                    title="Tambahkan ke Keranjang"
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
                    Cart
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>

        <!-- UPCOMING EVENTS (Exact 1200/687 Uncropped Posters inside #F0F9F9 band matching original!) -->
        <div v-if="featuredEvents.length" class="mt-16 border-t border-[#D8ECEC] pt-14">
          <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p class="font-heading text-xs font-semibold uppercase tracking-[0.14em] text-[#068FED]">
                Featured Programs
              </p>
              <h2 class="mt-1.5 text-2xl font-bold text-[#232323] sm:text-3xl">
                Upcoming Events
              </h2>
            </div>
            <NuxtLink to="/schedule" class="inline-flex items-center gap-1 font-heading text-sm font-semibold text-[#068FED] hover:underline">
              Lihat Semua Jadwal
              <ArrowUpRight class="h-4 w-4" />
            </NuxtLink>
          </div>

          <div
            class="mt-8 grid gap-6"
            :class="featuredEvents.length === 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'"
          >
            <article
              v-for="ev in featuredEvents"
              :key="ev.id"
              class="card-swiss group flex flex-col overflow-hidden"
            >
              <NuxtLink
                v-if="ev.flyerImage || ev.bannerImage"
                :to="`/events/${ev.slug}`"
                class="block aspect-[1200/687] w-full overflow-hidden border-b border-slate-100 bg-white"
              >
                <img
                  :src="ev.flyerImage || ev.bannerImage"
                  :alt="ev.title"
                  class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                  width="1200"
                  height="687"
                  loading="lazy"
                />
              </NuxtLink>
              <NuxtLink
                v-else
                :to="`/events/${ev.slug}`"
                class="relative flex flex-col justify-between border-b border-[#D8EBF8] bg-gradient-to-br from-[#F3FAFF] via-white to-[#EEF7FE] p-5 transition-colors hover:from-[#EAF6FF]"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="rounded bg-[#068FED] px-2.5 py-0.5 font-heading text-[10px] font-bold uppercase tracking-wider text-white">
                    {{ ev.activityType || ev.category }} · Terjadwal
                  </span>
                  <span v-if="ev.kodeRekap" class="font-mono text-[11px] font-semibold text-[#0374C4]">
                    {{ ev.kodeRekap }}
                  </span>
                </div>
                <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p class="font-heading text-lg font-bold text-[#232323]">
                      {{ formatDateRangeId(ev.startDate, ev.endDate) }}
                    </p>
                    <p class="mt-0.5 text-xs text-[#54595F]">
                      {{ ev.startTime }} – {{ ev.endTime }} WIB · {{ ev.format }} · Kuota {{ ev.quota }} peserta
                    </p>
                  </div>
                  <span class="rounded-md border border-[#B8DDFB] bg-white px-2.5 py-1 font-heading text-[11px] font-semibold text-[#0362A6]">
                    {{ ev.price > 0 ? formatIdr(ev.price) : 'Gratis · ' + ev.skpInfo }}
                  </span>
                </div>
              </NuxtLink>

              <div class="flex flex-1 flex-col p-5">
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span class="rounded bg-[#EEF7FE] px-2 py-0.5 font-heading font-semibold text-[#068FED]">
                    {{ ev.category }} · {{ ev.format }}
                  </span>
                  <span v-if="ev.regNumber" class="font-mono text-[10px] text-slate-500">
                    Reg. {{ ev.regNumber }}
                  </span>
                  <span v-else class="font-heading font-medium tabular-nums text-[#54595F]">
                    {{ formatDateRangeId(ev.startDate, ev.endDate) }}
                  </span>
                </div>

                <NuxtLink :to="`/events/${ev.slug}`">
                  <h3 class="mt-2.5 text-base font-bold leading-snug text-[#232323] transition-colors group-hover:text-[#068FED]">
                    {{ ev.title }}
                  </h3>
                </NuxtLink>
                <p class="mt-2 flex-1 text-sm leading-relaxed text-[#54595F]">
                  {{ ev.summary }}
                </p>

                <div
                  v-if="ev.rundown?.length || ev.speakers?.length"
                  class="mt-3 flex flex-wrap items-center gap-2 text-[11px]"
                >
                  <span
                    v-if="ev.speakers?.length"
                    class="rounded bg-[#F0F9F9] px-2 py-0.5 font-heading font-semibold text-teal-800"
                  >
                    {{ ev.speakers.length }} Narasumber Ahli
                  </span>
                  <span
                    v-if="ev.rundown?.length"
                    class="rounded bg-[#EEF7FE] px-2 py-0.5 font-heading font-semibold text-[#0374C4]"
                  >
                    {{ ev.rundown.length }} Sesi Rundown
                  </span>
                </div>

                <div class="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div class="flex items-center gap-2">
                    <NuxtLink
                      :to="`/events/${ev.slug}`"
                      class="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 font-heading text-xs font-semibold text-[#232323] transition-colors hover:border-[#068FED] hover:text-[#068FED]"
                    >
                      Detail &amp; Rundown
                      <ArrowRight class="h-3.5 w-3.5" />
                    </NuxtLink>
                    <a
                      :href="buildGoogleCalendarTemplateUrl(ev, config.public.siteUrl)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-md border border-slate-200 p-1.5 text-[#54595F] transition-colors hover:border-[#068FED] hover:text-[#068FED]"
                      title="Tambahkan ke Google Calendar"
                    >
                      <CalendarPlus class="h-4 w-4 text-[#068FED]" />
                    </a>
                  </div>
                  <button
                    type="button"
                    class="btn-primary !py-1.5 !px-4 !text-xs uppercase tracking-wide"
                    @click="registerEvent(ev)"
                  >
                    Daftar Sekarang
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 4: DYNAMIC TRAINING CALENDAR (Live from Admin + Google Calendar) -->
    <section id="kalender-pelatihan" class="border-b border-slate-100 bg-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div class="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div class="max-w-2xl">
            <span class="eyebrow">Schedule</span>
            <h2 class="mt-2.5 text-2xl font-bold text-[#232323] sm:text-4xl">
              Kalender Event Pelatihan <span class="text-[#068FED]">Dinamis</span>
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-[#54595F] sm:text-base">
              Pilih tampilan Kalender Bulanan, Matriks Tahunan (Jan–Des), atau Daftar Agenda. Terhubung langsung dengan jadwal resmi SIAKPEL Kemenkes &amp; Google Calendar.
            </p>
          </div>
          <NuxtLink to="/schedule" class="btn-secondary !py-2 !px-4 !text-xs shrink-0">
            Buka Halaman Schedule Penuh
            <ArrowUpRight class="h-4 w-4" />
          </NuxtLink>
        </div>

        <TrainingCalendar
          :events="allEvents"
          :google-connected="eventsRes?.googleSync?.connected"
          compact
        />
      </div>
    </section>

    <!-- SECTION 5: OUR BOARD (Centered Original Style + Exact 800/950 Uncropped Portraits) -->
    <section v-if="content.board.length" class="border-b border-slate-200/70 bg-[#F0F9F9]">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div class="mx-auto max-w-2xl text-center">
          <p class="font-heading text-xs font-semibold uppercase tracking-[0.14em] text-[#068FED]">
            Our Board
          </p>
          <h2 class="mt-2 text-2xl font-bold text-[#232323] sm:text-4xl">
            Meet Our Highly Experts Qualified Team
          </h2>
        </div>

        <div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <article
            v-for="member in content.board"
            :key="member.id || member.name"
            class="card-swiss group overflow-hidden text-center"
          >
            <div class="aspect-[800/950] w-full overflow-hidden border-b border-slate-100 bg-white">
              <img
                :src="member.image"
                :alt="member.name"
                class="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                width="800"
                height="950"
                loading="lazy"
              />
            </div>
            <div class="p-5">
              <h3 class="font-heading text-sm font-bold uppercase tracking-wide text-[#232323]">
                {{ member.name }}
              </h3>
              <p class="mt-1 text-xs leading-relaxed text-[#54595F]">
                {{ member.institution }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- SECTION 6: WHY CHOOSE EDUVERSE HEALTH (Clean White Section + Exact 4:3 Simulation Room) -->
    <section class="border-b border-slate-100 bg-white">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div class="grid items-start gap-10 lg:grid-cols-12">
          <div class="min-w-0 lg:col-span-5">
            <span class="eyebrow">Why Choose Us</span>
            <h2 class="mt-3 text-2xl font-bold text-[#232323] sm:text-4xl">
              {{ content.whyChoose.headline }}
              <span class="block text-[#068FED]">
                {{ content.whyChoose.headlineAccent }}
              </span>
            </h2>
            <p class="mt-4 text-sm leading-relaxed text-[#54595F] sm:text-base">
              {{ content.whyChoose.intro }}
            </p>
            <div class="mt-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
              <div class="aspect-[1000/572] w-full overflow-hidden bg-slate-50">
                <img
                  :src="content.whyChoose.facilityImage"
                  :alt="content.whyChoose.facilityCaption"
                  class="h-full w-full object-contain"
                  width="1000"
                  height="572"
                  loading="lazy"
                />
              </div>
              <p class="border-t border-slate-100 px-4 py-2.5 text-xs text-[#54595F]">
                {{ content.whyChoose.facilityCaption }}
              </p>
            </div>
          </div>

          <div class="min-w-0 space-y-4 lg:col-span-7">
            <div
              v-for="item in content.whyChoose.items"
              :key="item.id || item.title"
              class="card-swiss flex gap-4 p-6 sm:p-7"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF7FE] font-heading text-sm font-bold text-[#068FED]">
                {{ item.number }}
              </span>
              <div>
                <h3 class="text-lg font-bold text-[#232323]">{{ item.title }}</h3>
                <p class="mt-2 text-sm leading-relaxed text-[#54595F]">
                  {{ item.description }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 7: FREQUENTLY ASKED QUESTIONS + CORPORATE IN-HOUSE CTA -->
    <section class="bg-[#F0F9F9]">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
        <div class="grid items-start gap-12 lg:grid-cols-12">
          <div class="min-w-0 lg:col-span-7">
            <span class="eyebrow">FAQ</span>
            <h2 class="mt-2.5 text-2xl font-bold text-[#232323] sm:text-4xl">
              Frequently Asked Questions
            </h2>

            <div class="mt-7 space-y-3">
              <div
                v-for="(faq, idx) in content.faqs"
                :key="faq.id || faq.question"
                class="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
              >
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  :aria-expanded="openFaqIndex === idx"
                  @click="toggleFaq(idx)"
                >
                  <span class="font-heading text-sm font-semibold text-[#232323] sm:text-[15px]">{{ faq.question }}</span>
                  <ChevronDown
                    class="h-4 w-4 shrink-0 text-[#068FED] transition-transform duration-200"
                    :class="{ 'rotate-180': openFaqIndex === idx }"
                  />
                </button>
                <div
                  v-show="openFaqIndex === idx"
                  class="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-[#54595F]"
                >
                  {{ faq.answer }}
                </div>
              </div>
            </div>
          </div>

          <div class="min-w-0 lg:col-span-5">
            <div class="rounded-xl border border-[#068FED]/25 bg-white p-7 shadow-sm sm:p-8">
              <span class="font-heading text-[11px] font-semibold uppercase tracking-[0.12em] text-[#068FED]">
                {{ content.corporateCta.eyebrow }}
              </span>
              <h3 class="mt-3 text-xl font-bold leading-snug text-[#232323] sm:text-2xl">
                {{ content.corporateCta.headline }}
              </h3>
              <p class="mt-3 text-sm leading-relaxed text-[#54595F]">
                {{ content.corporateCta.description }}
              </p>

              <div class="mt-6 space-y-2 border-y border-slate-100 py-4 text-xs text-[#54595F]">
                <p><strong class="text-[#232323]">Alamat:</strong> {{ content.siteInfo.address }}</p>
                <p><strong class="text-[#232323]">WhatsApp:</strong> {{ content.siteInfo.phoneDisplay }}</p>
                <p><strong class="text-[#232323]">Email:</strong> {{ content.siteInfo.email }}</p>
              </div>

              <div class="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  class="btn-primary flex-1"
                  @click="openCorporateInquiry"
                >
                  {{ content.corporateCta.buttonLabel }}
                </button>
                <a
                  :href="whatsappHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-secondary flex-1"
                >
                  <MessageCircle class="h-4 w-4 text-teal-600" />
                  WhatsApp Kami
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

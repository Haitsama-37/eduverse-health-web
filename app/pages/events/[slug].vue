<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  ListChecks,
  MapPin,
  MessageCircle,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Users,
  X,
  ZoomIn,
} from 'lucide-vue-next'
import type { EventRundownItem, TrainingEvent } from '#shared/types/eduverse'
import {
  buildGoogleCalendarTemplateUrl,
  formatDateRangeId,
  formatIdr,
  getCategoryMeta,
  getStatusMeta,
} from '#shared/utils/calendar'

const route = useRoute()
const config = useRuntimeConfig()
const { content, ready } = useSiteContent()
const { open: openRegister } = useRegistrationModal()
const { addItem: addToCart } = useCart()

const slug = computed(() => String(route.params.slug || ''))

const [, { data: evRes, error: evErr }, { data: allRes }] = await Promise.all([
  ready,
  useFetch<{ event: TrainingEvent }>(() => `/api/events/${encodeURIComponent(slug.value)}`, {
    key: () => `event-detail-${slug.value}`,
  }),
  useFetch<{ events: TrainingEvent[] }>('/api/events', {
    key: 'event-detail-related-list',
  }),
])

if (evErr.value || !evRes.value?.event) {
  throw createError({ statusCode: 404, statusMessage: 'Kegiatan pelatihan tidak ditemukan.' })
}

const ev = computed<TrainingEvent>(() => evRes.value!.event)
const flyerSrc = computed(() => ev.value.flyerImage || ev.value.bannerImage || '')
const isCompleted = computed(() => ev.value.status === 'completed' || ev.value.status === 'cancelled')

const remainingSeats = computed(() => {
  if (isCompleted.value) return 0
  if (typeof ev.value.remainingSeats === 'number') return ev.value.remainingSeats
  return Math.max(0, (ev.value.quota || 0) - (ev.value.registeredCount || 0))
})

const occupancyPercent = computed(() => {
  const q = ev.value.quota || 1
  const filled = isCompleted.value ? ev.value.registeredCount || 0 : q - remainingSeats.value
  return Math.min(100, Math.max(0, Math.round((filled / q) * 100)))
})

// Group rundown items by day cleanly
const groupedRundown = computed<Array<{ day: string; items: EventRundownItem[] }>>(() => {
  const list = ev.value.rundown || []
  if (!list.length) return []
  const map = new Map<string, EventRundownItem[]>()
  for (const item of list) {
    const key = item.day?.trim() || formatDateRangeId(ev.value.startDate, ev.value.endDate)
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(item)
  }
  return Array.from(map.entries()).map(([day, items]) => ({ day, items }))
})

const relatedEvents = computed<TrainingEvent[]>(() => {
  const all = (allRes.value?.events || []).filter(item => item.id !== ev.value.id)
  const upcoming = all.filter(item => item.status === 'scheduled' || item.status === 'in-progress')
  const sameCat = all.filter(item => item.category === ev.value.category && !upcoming.some(u => u.id === item.id))
  return [...upcoming, ...sameCat.reverse()].slice(0, 3)
})

const lightboxOpen = ref(false)
const copiedLink = ref(false)

useSeoMeta({
  title: () => `${ev.value.title} — ${content.value.siteInfo.brandName}`,
  description: () => ev.value.summary || ev.value.description,
  ogImage: () => flyerSrc.value || content.value.hero.image,
})

const googleCalHref = computed(() => buildGoogleCalendarTemplateUrl(ev.value, config.public.siteUrl))

const waConsultHref = computed(() => {
  const waNum = (content.value.siteInfo.whatsappNumber || config.public.whatsappNumber).replace(/[^0-9]/g, '')
  const msg = `Halo ${content.value.siteInfo.brandName}, saya ingin bertanya lebih lanjut mengenai kegiatan "${ev.value.title}" (${formatDateRangeId(ev.value.startDate, ev.value.endDate)}).`
  return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
})

function shareOnWhatsApp() {
  if (!import.meta.client) return
  const pageUrl = window.location.href
  const text = `${ev.value.title}\nTanggal: ${formatDateRangeId(ev.value.startDate, ev.value.endDate)} (${ev.value.startTime}–${ev.value.endTime} WIB)\nInfo & Pendaftaran: ${pageUrl}`
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
}

async function copyShareLink() {
  if (!import.meta.client) return
  await navigator.clipboard.writeText(window.location.href)
  copiedLink.value = true
  setTimeout(() => (copiedLink.value = false), 2200)
}

function handleRegister() {
  openRegister({
    eventId: ev.value.id,
    eventTitle: ev.value.title,
    programSlug: ev.value.programSlug,
    category: ev.value.category,
    dateLabel: formatDateRangeId(ev.value.startDate, ev.value.endDate),
    price: ev.value.price,
    eventObj: ev.value,
  })
}

function handleAddToCart() {
  addToCart({
    key: `event:${ev.value.id}`,
    type: 'event',
    id: ev.value.id,
    slug: ev.value.slug,
    title: ev.value.title,
    category: ev.value.category,
    scheduleLabel: formatDateRangeId(ev.value.startDate, ev.value.endDate),
    price: ev.value.price,
    image: flyerSrc.value || '/images/about/gallery-1.webp',
  })
}

function speakerInitials(name: string): string {
  const clean = name
    .replace(/\b(dr\.|drg\.|drh\.|prof\.|apt\.|ns\.|h\.|hj\.)/gi, '')
    .split(',')[0]
    ?.trim() || name
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}
</script>

<template>
  <div class="bg-white">
    <!-- SECTION 1: HERO MICRO-LANDING BAND -->
    <section class="border-b border-slate-200/80 bg-gradient-to-b from-[#F0F9F9] via-[#F7FCFC] to-white">
      <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-14">
        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#54595F]">
          <NuxtLink to="/" class="hover:text-[#068FED]">Home</NuxtLink>
          <span class="text-slate-300">/</span>
          <NuxtLink to="/schedule" class="inline-flex items-center gap-1 hover:text-[#068FED]">
            <ArrowLeft class="h-3.5 w-3.5" />
            Schedule &amp; Kalender
          </NuxtLink>
          <span class="text-slate-300">/</span>
          <span class="line-clamp-1 font-medium text-[#232323]">{{ ev.kodeRekap || ev.category }}</span>
        </nav>

        <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <!-- Left: Event Title, Theme, Key Metadata & CTAs -->
          <div class="min-w-0 lg:col-span-7">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-heading text-[11px] font-bold"
                :style="{
                  backgroundColor: getStatusMeta(ev.status).bg,
                  color: getStatusMeta(ev.status).text,
                }"
              >
                <span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: getStatusMeta(ev.status).dot }" />
                {{ getStatusMeta(ev.status).label }}
              </span>
              <span
                class="rounded-md px-2.5 py-1 font-heading text-[11px] font-semibold"
                :style="{
                  backgroundColor: getCategoryMeta(ev.category).bg,
                  color: getCategoryMeta(ev.category).text,
                }"
              >
                {{ ev.activityType || ev.category }} · {{ ev.format }}
              </span>
              <span
                v-if="ev.kodeRekap"
                class="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#232323]"
              >
                {{ ev.kodeRekap }}
              </span>
            </div>

            <h1 class="mt-4 text-2xl font-bold leading-tight tracking-[-0.02em] text-[#232323] sm:text-3xl lg:text-[2.15rem]">
              {{ ev.title }}
            </h1>

            <p v-if="ev.theme" class="mt-3 border-l-3 border-[#068FED] pl-3.5 text-sm font-medium italic text-[#0362A6] sm:text-base">
              “{{ ev.theme }}”
            </p>

            <p class="mt-4 text-sm leading-relaxed text-[#54595F] sm:text-[15px]">
              {{ ev.summary }}
            </p>

            <!-- 4-Card Key Fact Strip -->
            <div class="mt-6 grid gap-3 sm:grid-cols-2">
              <div class="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF7FE] text-[#068FED]">
                  <Calendar class="h-4.5 w-4.5" />
                </div>
                <div class="min-w-0">
                  <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tanggal &amp; Waktu</p>
                  <p class="mt-0.5 text-xs font-bold text-[#232323]">
                    {{ formatDateRangeId(ev.startDate, ev.endDate) }}
                  </p>
                  <p class="font-mono text-[11px] text-[#54595F]">{{ ev.startTime }} – {{ ev.endTime }} WIB</p>
                </div>
              </div>

              <div class="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF9EC] text-[#B47B2C]">
                  <Award class="h-4.5 w-4.5" />
                </div>
                <div class="min-w-0">
                  <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Akreditasi &amp; SKP</p>
                  <p class="mt-0.5 text-xs font-bold text-[#232323]">{{ ev.skpInfo }}</p>
                  <p v-if="ev.regNumber" class="truncate font-mono text-[10px] text-slate-500" :title="ev.regNumber">
                    Reg. {{ ev.regNumber }}
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EEF7FE] text-[#068FED]">
                  <MapPin class="h-4.5 w-4.5" />
                </div>
                <div class="min-w-0">
                  <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Lokasi / Platform</p>
                  <p class="mt-0.5 text-xs font-bold leading-snug text-[#232323]">{{ ev.location }}</p>
                </div>
              </div>

              <div class="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Building2 class="h-4.5 w-4.5" />
                </div>
                <div class="min-w-0">
                  <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Penyelenggara &amp; Mitra</p>
                  <p class="mt-0.5 text-xs font-bold leading-snug text-[#232323]">{{ ev.partner }}</p>
                  <p class="text-[11px] text-[#54595F]">{{ content.siteInfo.brandName }} (Akreditasi A)</p>
                </div>
              </div>
            </div>

            <!-- Primary CTA Bar -->
            <div class="mt-7 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                class="btn-primary !px-6 !py-3 !text-xs uppercase tracking-wider"
                @click="handleRegister"
              >
                {{
                  isCompleted
                    ? 'Ajukan Batch Baru / In-House'
                    : remainingSeats === 0
                      ? 'Masuk Daftar Tunggu (Waitlist)'
                      : 'Daftar Sekarang'
                }}
              </button>

              <button
                v-if="!isCompleted && ev.price > 0"
                type="button"
                class="btn-secondary !px-4 !py-3 !text-xs"
                @click="handleAddToCart"
              >
                <ShoppingBag class="h-4 w-4 text-[#068FED]" />
                + Keranjang
              </button>

              <a
                :href="googleCalHref"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary !px-4 !py-3 !text-xs"
              >
                <CalendarPlus class="h-4 w-4 text-[#068FED]" />
                Google Calendar
              </a>

              <a
                :href="`/api/calendar/download?id=${encodeURIComponent(ev.id)}`"
                class="btn-secondary !px-3.5 !py-3 !text-xs"
                title="Unduh file iCalendar (.ics)"
              >
                <Download class="h-4 w-4" />
                .ics
              </a>

              <button
                type="button"
                class="btn-secondary !px-3.5 !py-3 !text-xs"
                title="Salin link halaman event"
                @click="copyShareLink"
              >
                <Check v-if="copiedLink" class="h-4 w-4 text-emerald-600" />
                <Copy v-else class="h-4 w-4" />
                {{ copiedLink ? 'Tersalin' : 'Salin Link' }}
              </button>

              <button
                type="button"
                class="btn-secondary !px-3.5 !py-3 !text-xs"
                title="Bagikan ke WhatsApp"
                @click="shareOnWhatsApp"
              >
                <Share2 class="h-4 w-4 text-teal-600" />
                Share
              </button>
            </div>
          </div>

          <!-- Right: Uncropped Flyer Showcase (with Zoom Lightbox) OR Executive Event Brief Card -->
          <div class="min-w-0 lg:col-span-5">
            <div
              v-if="flyerSrc"
              class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-900/6"
            >
              <button
                type="button"
                class="relative block w-full overflow-hidden rounded-xl bg-slate-50 text-left focus:outline-none"
                aria-label="Perbesar flyer kegiatan"
                @click="lightboxOpen = true"
              >
                <img
                  :src="flyerSrc"
                  :alt="`Flyer ${ev.title}`"
                  class="mx-auto max-h-[540px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                />
                <span class="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#232323]/85 px-3 py-1.5 font-heading text-[11px] font-semibold text-white backdrop-blur-xs">
                  <ZoomIn class="h-3.5 w-3.5" />
                  Perbesar Flyer
                </span>
              </button>
            </div>

            <!-- Fallback Executive Official Event Brief Card when no flyer uploaded yet -->
            <div
              v-else
              class="overflow-hidden rounded-2xl border border-[#B8DDFB] bg-white shadow-lg shadow-slate-900/6"
            >
              <div class="bg-gradient-to-br from-[#068FED] to-[#0362A6] p-6 text-white">
                <div class="flex items-center justify-between gap-2">
                  <span class="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 font-heading text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
                    <ShieldCheck class="h-3.5 w-3.5" />
                    {{ content.siteInfo.accreditationLabel }}
                  </span>
                  <span v-if="ev.kodeRekap" class="font-mono text-xs font-bold text-white/90">
                    {{ ev.kodeRekap }}
                  </span>
                </div>

                <p class="mt-5 font-heading text-xs font-semibold uppercase tracking-[0.14em] text-sky-100">
                  {{ ev.activityType || ev.category }} · {{ ev.format }}
                </p>
                <p class="mt-1 font-heading text-2xl font-extrabold leading-tight">
                  {{ formatDateRangeId(ev.startDate, ev.endDate) }}
                </p>
                <p class="mt-1 font-mono text-xs text-sky-100">
                  {{ ev.startTime }} – {{ ev.endTime }} WIB
                </p>
              </div>

              <div class="space-y-4 p-6">
                <div class="flex items-baseline justify-between border-b border-slate-100 pb-4">
                  <span class="text-xs font-medium text-[#54595F]">Investasi Registrasi</span>
                  <span class="font-heading text-xl font-extrabold text-[#232323]">
                    {{ ev.price > 0 ? formatIdr(ev.price) : 'GRATIS (Rp 0)' }}
                  </span>
                </div>

                <!-- Seat Availability Progress -->
                <div>
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-semibold text-[#232323]">
                      {{ isCompleted ? 'Realisasi Peserta LMS' : 'Ketersediaan Kuota' }}
                    </span>
                    <span class="font-mono font-bold text-[#0374C4]">
                      <template v-if="isCompleted">
                        {{ ev.registeredCount }} / {{ ev.quota }} peserta
                      </template>
                      <template v-else>
                        Tersisa {{ remainingSeats }} / {{ ev.quota }} kursi
                      </template>
                    </span>
                  </div>
                  <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      class="h-full rounded-full transition-all"
                      :class="isCompleted ? 'bg-emerald-500' : 'bg-[#068FED]'"
                      :style="{ width: `${occupancyPercent}%` }"
                    />
                  </div>
                </div>

                <div v-if="ev.regNumber" class="rounded-lg border hairline bg-[#FAFBFD] p-3 text-xs">
                  <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Nomor Registrasi SIAKPEL Kemenkes RI</p>
                  <p class="mt-0.5 font-mono font-bold text-[#232323]">{{ ev.regNumber }}</p>
                </div>

                <p class="text-[11px] leading-relaxed text-[#767D86]">
                  Diselenggarakan oleh <strong>{{ content.siteInfo.fullTitle }}</strong> (No. SK {{ content.siteInfo.accreditationNumber }}) terintegrasi resmi dengan LMS Plataran Sehat Kemenkes RI.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 2: MAIN LANDING CONTENT + STICKY SIDEBAR -->
    <section class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div class="grid items-start gap-10 lg:grid-cols-12">
        <!-- LEFT 8 COLS: DYNAMIC STRUCTURED SECTIONS -->
        <div class="min-w-0 space-y-12 lg:col-span-8">
          <!-- 1. Tentang Kegiatan & Tujuan -->
          <div>
            <span class="eyebrow">Overview</span>
            <h2 class="mt-2 text-2xl font-bold text-[#232323]">Tentang Kegiatan</h2>
            <p class="mt-3 text-sm leading-relaxed text-[#54595F] sm:text-[15px]">
              {{ ev.description || ev.summary }}
            </p>

            <div v-if="ev.objectives?.length" class="mt-6 rounded-xl border hairline bg-[#FAFBFD] p-5 sm:p-6">
              <h3 class="flex items-center gap-2 font-heading text-sm font-bold text-[#232323]">
                <ListChecks class="h-4.5 w-4.5 text-[#068FED]" />
                Tujuan Pembelajaran
              </h3>
              <ul class="mt-3.5 space-y-2.5 text-sm text-[#54595F]">
                <li v-for="(obj, idx) in ev.objectives" :key="idx" class="flex items-start gap-2.5">
                  <span class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EEF7FE] font-mono text-[10px] font-bold text-[#0374C4]">
                    {{ idx + 1 }}
                  </span>
                  <span class="leading-relaxed">{{ obj }}</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- 2. Narasumber & Moderator -->
          <div v-if="ev.speakers?.length">
            <span class="eyebrow">Expert Faculty</span>
            <h2 class="mt-2 text-2xl font-bold text-[#232323]">Narasumber &amp; Moderator</h2>
            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <article
                v-for="(sp, idx) in ev.speakers"
                :key="`${sp.name}-${idx}`"
                class="flex gap-3.5 rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-colors hover:border-[#068FED]/50"
              >
                <div class="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-[#EEF7FE]">
                  <img
                    v-if="sp.photo"
                    :src="sp.photo"
                    :alt="sp.name"
                    class="h-full w-full object-contain"
                    loading="lazy"
                  />
                  <div
                    v-else
                    class="flex h-full w-full items-center justify-center font-heading text-sm font-bold text-[#0374C4]"
                  >
                    {{ speakerInitials(sp.name) }}
                  </div>
                </div>
                <div class="min-w-0 flex-1">
                  <span class="inline-block rounded bg-[#EEF7FE] px-2 py-0.5 font-heading text-[10px] font-semibold text-[#0362A6]">
                    {{ sp.role }}
                  </span>
                  <h3 class="mt-1.5 font-heading text-sm font-bold leading-snug text-[#232323]">
                    {{ sp.name }}
                  </h3>
                  <p v-if="sp.institution" class="mt-0.5 text-xs text-[#54595F]">
                    {{ sp.institution }}
                  </p>
                  <p v-if="sp.topic" class="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-[#767D86]">
                    <strong class="text-[#232323]">Topik:</strong> {{ sp.topic }}
                  </p>
                </div>
              </article>
            </div>
          </div>

          <!-- 3. Rundown / Susunan Acara -->
          <div v-if="groupedRundown.length">
            <span class="eyebrow">Schedule &amp; Curriculum</span>
            <h2 class="mt-2 text-2xl font-bold text-[#232323]">Rundown / Susunan Acara</h2>
            <p class="mt-1 text-xs text-[#54595F]">
              Seluruh jadwal mengikuti Waktu Indonesia Barat (WIB) dan mengacu pada Kerangka Acuan Kerja (KAK) resmi SIAKPEL Kemenkes RI.
            </p>

            <div class="mt-5 space-y-6">
              <div
                v-for="group in groupedRundown"
                :key="group.day"
                class="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div class="flex items-center justify-between bg-[#068FED] px-5 py-3 text-white">
                  <h3 class="font-heading text-xs font-bold uppercase tracking-wider">
                    {{ group.day }}
                  </h3>
                  <span class="font-mono text-[11px] text-sky-100">
                    {{ group.items.length }} sesi
                  </span>
                </div>

                <div class="divide-y divide-slate-100">
                  <div
                    v-for="(item, idx) in group.items"
                    :key="`${item.time}-${idx}`"
                    class="grid gap-3 p-4 transition-colors hover:bg-[#FAFBFD] sm:grid-cols-12 sm:items-start"
                  >
                    <div class="sm:col-span-3">
                      <span class="inline-flex items-center gap-1.5 rounded-md bg-[#F0F9FF] px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-[#0362A6]">
                        <Clock class="h-3 w-3 shrink-0" />
                        {{ item.time }}
                      </span>
                      <span
                        v-if="item.credit && item.credit !== '-'"
                        class="mt-1.5 block w-fit rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700"
                      >
                        {{ item.credit }}
                      </span>
                    </div>

                    <div class="sm:col-span-9">
                      <h4 class="font-heading text-sm font-bold leading-snug text-[#232323]">
                        {{ item.title }}
                      </h4>
                      <p v-if="item.description" class="mt-1 text-xs leading-relaxed text-[#54595F]">
                        {{ item.description }}
                      </p>
                      <p v-if="item.speaker" class="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0374C4]">
                        <GraduationCap class="h-3.5 w-3.5" />
                        {{ item.speaker }}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 4. Fasilitas & Benefit Peserta -->
          <div v-if="ev.benefits?.length" class="rounded-2xl border border-[#D8ECEC] bg-[#F0F9F9] p-6">
            <span class="eyebrow">Facilities &amp; Benefits</span>
            <h2 class="mt-2 text-xl font-bold text-[#232323]">Fasilitas &amp; Benefit Peserta</h2>
            <div class="mt-4 grid gap-3 sm:grid-cols-2">
              <div
                v-for="(b, idx) in ev.benefits"
                :key="idx"
                class="flex items-start gap-2.5 rounded-xl border border-white bg-white p-3.5 text-xs leading-relaxed text-[#232323] shadow-2xs"
              >
                <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-[#068FED]" />
                <span>{{ b }}</span>
              </div>
            </div>
          </div>

          <!-- 5. Sasaran Profesi & Persyaratan -->
          <div v-if="ev.targetProfessions?.length || ev.requirements?.length" class="grid gap-6 md:grid-cols-2">
            <div v-if="ev.targetProfessions?.length" class="rounded-xl border hairline bg-white p-5">
              <h3 class="flex items-center gap-2 font-heading text-sm font-bold text-[#232323]">
                <Users class="h-4 w-4 text-[#068FED]" />
                Sasaran Profesi (SIAKPEL Kemenkes)
              </h3>
              <div class="mt-3.5 flex flex-wrap gap-1.5">
                <span
                  v-for="(prof, idx) in ev.targetProfessions"
                  :key="idx"
                  class="rounded-md border border-slate-200 bg-[#FAFBFD] px-2.5 py-1 text-[11px] font-medium text-[#54595F]"
                >
                  {{ prof }}
                </span>
              </div>
            </div>

            <div v-if="ev.requirements?.length" class="rounded-xl border hairline bg-white p-5">
              <h3 class="flex items-center gap-2 font-heading text-sm font-bold text-[#232323]">
                <FileText class="h-4 w-4 text-[#068FED]" />
                Persyaratan &amp; Ketentuan LMS
              </h3>
              <ul class="mt-3.5 space-y-2 text-xs leading-relaxed text-[#54595F]">
                <li v-for="(req, idx) in ev.requirements" :key="idx" class="flex items-start gap-2">
                  <Check class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{{ req }}</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- 6. Linked Program Syllabus or Brochure -->
          <div
            v-if="ev.programSlug || ev.brochureUrl"
            class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#B8DDFB] bg-[#F5FAFF] p-5"
          >
            <div>
              <p class="font-heading text-sm font-bold text-[#0B1829]">Dokumen &amp; Silabus Terkait</p>
              <p class="mt-0.5 text-xs text-[#54595F]">
                Pelajari kurikulum lengkap modul pembelajaran atau unduh brosur resmi kegiatan ini.
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <NuxtLink
                v-if="ev.programSlug"
                :to="`/programs/${ev.programSlug}`"
                class="btn-primary !py-2 !px-4 !text-xs"
              >
                <BookOpen class="h-3.5 w-3.5" />
                Lihat Silabus Program
              </NuxtLink>
              <a
                v-if="ev.brochureUrl"
                :href="ev.brochureUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary !py-2 !px-4 !text-xs"
              >
                <ExternalLink class="h-3.5 w-3.5" />
                Unduh Brosur
              </a>
            </div>
          </div>
        </div>

        <!-- RIGHT 4 COLS: STICKY REGISTRATION SIDEBAR -->
        <aside class="lg:sticky lg:top-24 lg:col-span-4">
          <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md shadow-slate-900/5">
            <div class="border-b border-slate-100 bg-[#FAFBFD] p-5">
              <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {{ isCompleted ? 'Status Kegiatan' : 'Investasi Pendaftaran' }}
              </p>
              <p class="mt-1 font-heading text-2xl font-extrabold text-[#232323]">
                <template v-if="isCompleted">Telah Terlaksana</template>
                <template v-else-if="ev.price > 0">{{ formatIdr(ev.price) }}</template>
                <template v-else>GRATIS (Rp 0)</template>
              </p>
              <p v-if="!isCompleted && ev.price > 0" class="mt-1 text-[11px] text-emerald-700 font-medium">
                Diskon Kolektif 10% otomatis untuk pendaftaran ≥ 5 peserta.
              </p>
            </div>

            <div class="space-y-4 p-5 text-xs">
              <!-- Live Seat Meter -->
              <div>
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-[#232323]">
                    {{ isCompleted ? 'Peserta Aktif LMS' : 'Sisa Kuota Real-Time' }}
                  </span>
                  <span class="font-mono font-bold text-[#0374C4]">
                    {{ isCompleted ? `${ev.registeredCount} / ${ev.quota}` : `${remainingSeats} / ${ev.quota} kursi` }}
                  </span>
                </div>
                <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    class="h-full rounded-full"
                    :class="isCompleted ? 'bg-emerald-500' : remainingSeats === 0 ? 'bg-amber-500' : 'bg-[#068FED]'"
                    :style="{ width: `${occupancyPercent}%` }"
                  />
                </div>
              </div>

              <dl class="space-y-2.5 border-y border-slate-100 py-4 text-xs">
                <div class="flex justify-between gap-2">
                  <dt class="text-slate-500">Tanggal</dt>
                  <dd class="text-right font-semibold text-[#232323]">{{ formatDateRangeId(ev.startDate, ev.endDate) }}</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-slate-500">Waktu</dt>
                  <dd class="font-mono font-semibold text-[#232323]">{{ ev.startTime }} – {{ ev.endTime }} WIB</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-slate-500">Format</dt>
                  <dd class="font-semibold text-[#232323]">{{ ev.format }} · {{ ev.participantType }}</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-slate-500">Akreditasi</dt>
                  <dd class="text-right font-semibold text-[#0362A6]">{{ ev.skpInfo }}</dd>
                </div>
              </dl>

              <div class="space-y-2.5">
                <button
                  type="button"
                  class="btn-primary w-full !py-3 !text-xs uppercase tracking-wider"
                  @click="handleRegister"
                >
                  {{
                    isCompleted
                      ? 'Ajukan Batch Baru / In-House'
                      : remainingSeats === 0
                        ? 'Masuk Daftar Tunggu'
                        : 'Daftar Sekarang'
                  }}
                </button>

                <button
                  v-if="!isCompleted && ev.price > 0"
                  type="button"
                  class="btn-secondary w-full !py-2.5 !text-xs"
                  @click="handleAddToCart"
                >
                  <ShoppingBag class="h-4 w-4 text-[#068FED]" />
                  Tambahkan ke Keranjang
                </button>

                <a
                  :href="waConsultHref"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-secondary w-full !border-teal-200 !bg-teal-50/70 !py-2.5 !text-xs !text-teal-800 hover:!bg-teal-100"
                >
                  <MessageCircle class="h-4 w-4 text-teal-600" />
                  Konsultasi via WhatsApp
                </a>
              </div>

              <div class="pt-1 text-center">
                <NuxtLink to="/cek-pendaftaran" class="font-heading text-[11px] font-semibold text-[#068FED] hover:underline">
                  Sudah mendaftar? Cek Status &amp; Upload Bukti Bayar →
                </NuxtLink>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- SECTION 3: RELATED / UPCOMING EVENTS -->
    <section v-if="relatedEvents.length" class="border-t border-slate-200/80 bg-[#F0F9F9] py-14">
      <div class="mx-auto max-w-7xl px-4 sm:px-6">
        <div class="flex items-end justify-between gap-4">
          <div>
            <span class="eyebrow">Explore More</span>
            <h2 class="mt-1.5 text-2xl font-bold text-[#232323]">Kegiatan Lainnya di Eduverse Health</h2>
          </div>
          <NuxtLink to="/schedule" class="inline-flex items-center gap-1 font-heading text-xs font-semibold text-[#068FED] hover:underline">
            Semua Jadwal
            <ArrowUpRight class="h-4 w-4" />
          </NuxtLink>
        </div>

        <div class="mt-7 grid gap-5 md:grid-cols-3">
          <NuxtLink
            v-for="rel in relatedEvents"
            :key="rel.id"
            :to="`/events/${rel.slug}`"
            class="card-swiss group flex flex-col p-5"
          >
            <div class="flex items-center justify-between gap-2 text-[11px]">
              <span
                class="rounded px-2 py-0.5 font-heading font-semibold"
                :style="{
                  backgroundColor: getStatusMeta(rel.status).bg,
                  color: getStatusMeta(rel.status).text,
                }"
              >
                {{ getStatusMeta(rel.status).label }}
              </span>
              <span class="font-mono text-slate-500">{{ formatDateRangeId(rel.startDate, rel.endDate) }}</span>
            </div>
            <h3 class="mt-3 line-clamp-2 font-heading text-sm font-bold leading-snug text-[#232323] group-hover:text-[#068FED]">
              {{ rel.title }}
            </h3>
            <p class="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-[#54595F]">
              {{ rel.summary }}
            </p>
            <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-[#068FED]">
              <span>{{ rel.skpInfo }}</span>
              <ArrowUpRight class="h-4 w-4" />
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- FLYER FULL-SCREEN LIGHTBOX -->
    <Teleport to="body">
      <div
        v-if="lightboxOpen && flyerSrc"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        @click.self="lightboxOpen = false"
      >
        <div class="relative max-h-[92vh] max-w-5xl">
          <button
            type="button"
            class="absolute -right-2 -top-10 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            @click="lightboxOpen = false"
          >
            <X class="h-4 w-4" />
            Tutup
          </button>
          <img
            :src="flyerSrc"
            :alt="`Flyer ${ev.title}`"
            class="max-h-[88vh] w-auto rounded-xl bg-white object-contain shadow-2xl"
          />
        </div>
      </div>
    </Teleport>
  </div>
</template>

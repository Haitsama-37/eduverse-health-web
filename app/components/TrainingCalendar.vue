<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowUpRight,
  Building2,
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  List,
  MapPin,
  Search,
  Table2,
} from 'lucide-vue-next'
import type { TrainingCategory, TrainingEvent } from '#shared/types/eduverse'
import {
  DAYS_SHORT_ID,
  MONTHS_ID,
  MONTHS_SHORT_ID,
  TRAINING_CATEGORIES,
  buildGoogleCalendarTemplateUrl,
  formatDateRangeId,
  formatDaySpan,
  formatIdr,
  getCategoryMeta,
  getStatusMeta,
  parseIsoDateParts,
} from '#shared/utils/calendar'

const props = withDefaults(
  defineProps<{
    events: TrainingEvent[]
    compact?: boolean
    initialCategory?: string
    initialView?: 'calendar' | 'matrix' | 'agenda'
    initialEventSlug?: string
    googleConnected?: boolean
  }>(),
  {
    compact: false,
    initialCategory: 'all',
    initialView: 'calendar',
    initialEventSlug: '',
    googleConnected: false,
  },
)

const config = useRuntimeConfig()
const { open: openRegister } = useRegistrationModal()

const activeView = ref<'calendar' | 'matrix' | 'agenda'>(props.initialView)
const selectedCategory = ref<string>(props.initialCategory || 'all')
const selectedFormat = ref<string>('all')
const selectedStatus = ref<string>('all')
const searchTerm = ref('')
const subscribeOpen = ref(false)

// Default to December 2026 (current month with upcoming Workshop EDL-GCP)
const currentYear = ref(2026)
const currentMonth = ref(11) // 0-indexed: 11 = December
const selectedDateIso = ref<string>('2026-12-22')

watch(
  () => props.initialCategory,
  (val) => {
    if (val) selectedCategory.value = val
  },
)

watch(
  () => [props.initialEventSlug, props.events] as const,
  ([slug, evs]) => {
    if (slug && evs.length) {
      const found = evs.find(e => e.slug === slug || e.id === slug)
      if (found) {
        navigateTo(`/events/${found.slug}`, { replace: true })
      }
    }
  },
  { immediate: true },
)

const filteredEvents = computed(() => {
  return props.events.filter((ev) => {
    if (selectedCategory.value !== 'all' && ev.category !== selectedCategory.value) return false
    if (selectedFormat.value !== 'all' && ev.format !== selectedFormat.value) return false
    if (selectedStatus.value === 'upcoming' && !['scheduled', 'in-progress', 'planned'].includes(ev.status)) {
      return false
    }
    if (selectedStatus.value === 'completed' && ev.status !== 'completed') return false
    if (searchTerm.value.trim()) {
      const q = searchTerm.value.trim().toLowerCase()
      const hay = `${ev.title} ${ev.category} ${ev.partner} ${ev.location} ${ev.summary} ${ev.kodeRekap || ''} ${ev.regNumber || ''} ${ev.activityType || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

// Calendar month grid cells (Monday-first)
interface CalendarCell {
  iso: string
  day: number
  inCurrentMonth: boolean
  isToday: boolean
  events: TrainingEvent[]
}

const todayIso = '2026-12-14'

const monthGrid = computed<CalendarCell[]>(() => {
  const year = currentYear.value
  const month = currentMonth.value
  const firstDay = new Date(Date.UTC(year, month, 1))
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

  // Monday = 0, Sunday = 6
  const startOffset = (firstDay.getUTCDay() + 6) % 7
  const prevMonthDays = new Date(Date.UTC(year, month, 0)).getUTCDate()

  const cells: CalendarCell[] = []
  const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7

  for (let i = 0; i < totalSlots; i++) {
    let cellYear = year
    let cellMonth = month
    let dayNum = 1
    let inCurrentMonth = true

    if (i < startOffset) {
      inCurrentMonth = false
      dayNum = prevMonthDays - startOffset + i + 1
      cellMonth = month - 1
      if (cellMonth < 0) {
        cellMonth = 11
        cellYear -= 1
      }
    } else if (i >= startOffset + daysInMonth) {
      inCurrentMonth = false
      dayNum = i - (startOffset + daysInMonth) + 1
      cellMonth = month + 1
      if (cellMonth > 11) {
        cellMonth = 0
        cellYear += 1
      }
    } else {
      dayNum = i - startOffset + 1
    }

    const iso = `${cellYear}-${String(cellMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
    const dayEvents = filteredEvents.value.filter(ev => ev.startDate <= iso && (ev.endDate || ev.startDate) >= iso)

    cells.push({
      iso,
      day: dayNum,
      inCurrentMonth,
      isToday: iso === todayIso,
      events: dayEvents,
    })
  }
  return cells
})

const monthEvents = computed(() => {
  const ym = `${currentYear.value}-${String(currentMonth.value + 1).padStart(2, '0')}`
  return filteredEvents.value.filter(
    ev => ev.startDate.startsWith(ym) || (ev.endDate && ev.endDate.startsWith(ym)),
  )
})

const selectedDayEvents = computed(() => {
  if (!selectedDateIso.value) return []
  return filteredEvents.value.filter(
    ev => ev.startDate <= selectedDateIso.value && (ev.endDate || ev.startDate) >= selectedDateIso.value,
  )
})

// Full-year Matrix (Jan–Des) so both 2026 events and January 2027 events appear cleanly
const matrixYear = ref(2026)
const matrixMonths = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] // Jan (0) to Des (11)

interface MatrixRow {
  key: string
  category: TrainingCategory
  title: string
  partner: string
  participantType: string
  byMonth: Record<number, TrainingEvent[]>
}

const matrixRows = computed<MatrixRow[]>(() => {
  const rowsMap = new Map<string, MatrixRow>()
  const yearStr = String(matrixYear.value)
  for (const ev of filteredEvents.value) {
    if (!ev.startDate.startsWith(yearStr)) continue
    // Group same base program across months if same normalized base title
    const baseTitle = ev.title.replace(/\s*\((?:Batch|Angkatan)\s*\d+\)\s*$/i, '').trim()
    const key = `${ev.category}::${baseTitle.toLowerCase()}`
    if (!rowsMap.has(key)) {
      rowsMap.set(key, {
        key,
        category: ev.category,
        title: baseTitle,
        partner: ev.partner,
        participantType: ev.participantType,
        byMonth: {},
      })
    }
    const row = rowsMap.get(key)!
    const mIdx = parseIsoDateParts(ev.startDate).month - 1
    if (!row.byMonth[mIdx]) row.byMonth[mIdx] = []
    row.byMonth[mIdx]!.push(ev)
  }
  return Array.from(rowsMap.values())
})

function prevMonth() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

function nextMonth() {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

function jumpToToday() {
  currentYear.value = 2026
  currentMonth.value = 11
  selectedDateIso.value = todayIso
}

function jumpToMonth(year: number, monthIndex: number) {
  currentYear.value = year
  currentMonth.value = monthIndex
}

function openEventDetail(ev: TrainingEvent) {
  navigateTo(`/events/${ev.slug}`)
}

function registerForEvent(ev: TrainingEvent) {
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

function googleCalHref(ev: TrainingEvent) {
  return buildGoogleCalendarTemplateUrl(ev, config.public.siteUrl)
}
</script>

<template>
  <div class="space-y-5">
    <!-- Top Controls Bar -->
    <div class="flex flex-col gap-4 rounded-xl border hairline bg-white p-4 sm:p-5">
      <div class="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <!-- View Switcher -->
        <div class="grid w-full grid-cols-3 rounded-lg border hairline bg-[#FAFBFD] p-1 sm:inline-flex sm:w-auto sm:items-center">
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:px-3"
            :class="activeView === 'calendar' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:text-[#0B1829]'"
            @click="activeView = 'calendar'"
          >
            <Grid3X3 class="h-3.5 w-3.5 shrink-0" />
            <span class="sm:hidden">Bulanan</span>
            <span class="hidden sm:inline">Kalender Bulanan</span>
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:px-3"
            :class="activeView === 'matrix' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:text-[#0B1829]'"
            @click="activeView = 'matrix'"
          >
            <Table2 class="h-3.5 w-3.5 shrink-0" />
            <span class="sm:hidden">Matriks</span>
            <span class="hidden sm:inline">Matriks Tahunan</span>
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors sm:px-3"
            :class="activeView === 'agenda' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:text-[#0B1829]'"
            @click="activeView = 'agenda'"
          >
            <List class="h-3.5 w-3.5 shrink-0" />
            <span class="sm:hidden">Agenda</span>
            <span class="hidden sm:inline">Daftar Agenda</span>
          </button>
        </div>

        <!-- Search + Google Calendar Subscribe -->
        <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div class="relative flex-1 sm:w-64">
            <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              v-model="searchTerm"
              type="search"
              placeholder="Cari judul, mitra, lokasi..."
              class="w-full rounded-lg border hairline bg-[#FAFBFD] py-2 pl-9 pr-3 text-xs text-[#0B1829] placeholder:text-slate-400 focus:border-[#068FED] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            class="btn-secondary !py-2 !px-3.5 !text-xs"
            @click="subscribeOpen = true"
          >
            <CalendarPlus class="h-3.5 w-3.5 text-[#068FED]" />
            Connect Google Calendar
          </button>
        </div>
      </div>

      <!-- Category & Format Filters -->
      <div class="flex flex-wrap items-center justify-between gap-3 border-t hairline pt-3.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
            :class="
              selectedCategory === 'all'
                ? 'bg-[#068FED] text-white'
                : 'border hairline bg-[#FAFBFD] text-slate-600 hover:border-[#068FED]/50 hover:text-[#0B1829]'
            "
            @click="selectedCategory = 'all'"
          >
            Semua ({{ events.length }})
          </button>
          <button
            v-for="cat in TRAINING_CATEGORIES"
            :key="cat"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
            :class="
              selectedCategory === cat
                ? 'bg-[#0B1829] text-white'
                : 'border hairline bg-white text-slate-600 hover:border-slate-300 hover:text-[#0B1829]'
            "
            @click="selectedCategory = cat"
          >
            <span
              class="h-2 w-2 rounded-full"
              :style="{ backgroundColor: getCategoryMeta(cat).dot }"
            />
            {{ cat }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Status:</span>
          <select
            v-model="selectedStatus"
            aria-label="Filter status kegiatan"
            class="rounded-md border hairline bg-[#FAFBFD] px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#068FED] focus:outline-none"
          >
            <option value="all">Semua Status</option>
            <option value="upcoming">Terjadwal (Mendatang)</option>
            <option value="completed">Selesai (Terlaksana)</option>
          </select>
          <span class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Format:</span>
          <select
            v-model="selectedFormat"
            aria-label="Filter format pelatihan"
            class="rounded-md border hairline bg-[#FAFBFD] px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-[#068FED] focus:outline-none"
          >
            <option value="all">Semua Format</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Offline">Offline</option>
            <option value="Online">Online</option>
          </select>
        </div>
      </div>
    </div>

    <!-- VIEW 1: MONTHLY CALENDAR GRID -->
    <div v-if="activeView === 'calendar'" class="grid gap-5 lg:grid-cols-12">
      <!-- Calendar Grid (8 cols) -->
      <div class="min-w-0 overflow-hidden rounded-xl border hairline bg-white lg:col-span-8">
        <!-- Month Header -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b hairline px-4 py-3.5 sm:px-5">
          <div class="flex items-center gap-2">
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg border hairline text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              aria-label="Bulan sebelumnya"
              @click="prevMonth"
            >
              <ChevronLeft class="h-4 w-4" />
            </button>
            <h3 class="min-w-[160px] text-center text-base font-bold text-[#0B1829]">
              {{ MONTHS_ID[currentMonth] }} {{ currentYear }}
            </h3>
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg border hairline text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              aria-label="Bulan berikutnya"
              @click="nextMonth"
            >
              <ChevronRight class="h-4 w-4" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              class="rounded-md border hairline px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              @click="jumpToMonth(2026, 4)"
            >
              Mei 2026
            </button>
            <button
              type="button"
              class="rounded-md border hairline px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              @click="jumpToMonth(2026, 6)"
            >
              Jul 2026
            </button>
            <button
              type="button"
              class="rounded-md border hairline px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              @click="jumpToMonth(2026, 10)"
            >
              Nov 2026
            </button>
            <button
              type="button"
              class="rounded-md border hairline px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              @click="jumpToToday"
            >
              Des 2026
            </button>
            <button
              type="button"
              class="rounded-md border hairline px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
              @click="jumpToMonth(2027, 0)"
            >
              Jan 2027
            </button>
          </div>
        </div>

        <!-- Day-of-week Header -->
        <div class="grid grid-cols-7 border-b hairline bg-[#FAFBFD]">
          <div
            v-for="d in DAYS_SHORT_ID"
            :key="d"
            class="py-2.5 text-center font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500"
          >
            {{ d }}
          </div>
        </div>

        <!-- Days Grid -->
        <div class="grid grid-cols-7 divide-x divide-y divide-slate-900/6">
          <div
            v-for="cell in monthGrid"
            :key="cell.iso"
            class="min-h-[68px] cursor-pointer p-1.5 transition-colors sm:min-h-[104px] sm:p-2"
            :class="[
              cell.inCurrentMonth ? 'bg-white' : 'bg-slate-50/70 text-slate-400',
              selectedDateIso === cell.iso ? 'ring-2 ring-inset ring-[#068FED] bg-[#F5FAFF]' : 'hover:bg-slate-50',
            ]"
            @click="selectedDateIso = cell.iso"
          >
            <div class="flex items-center justify-between">
              <span
                class="inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs tabular-nums"
                :class="
                  cell.isToday
                    ? 'bg-[#068FED] font-bold text-white'
                    : cell.inCurrentMonth
                      ? 'font-semibold text-[#0B1829]'
                      : 'text-slate-400'
                "
              >
                {{ cell.day }}
              </span>
              <span
                v-if="cell.events.length > 0"
                class="font-mono text-[10px] font-semibold text-[#0374C4] sm:hidden"
              >
                {{ cell.events.length }}
              </span>
            </div>

            <!-- Mobile Dots -->
            <div v-if="cell.events.length > 0" class="mt-1.5 flex flex-wrap gap-1 sm:hidden">
              <span
                v-for="ev in cell.events.slice(0, 4)"
                :key="ev.id"
                class="h-2 w-2 rounded-full"
                :style="{ backgroundColor: getCategoryMeta(ev.category).dot }"
              />
            </div>

            <!-- Desktop Event Pills -->
            <div class="mt-1.5 hidden space-y-1 sm:block">
              <NuxtLink
                v-for="ev in cell.events.slice(0, 2)"
                :key="ev.id"
                :to="`/events/${ev.slug}`"
                class="block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-opacity hover:opacity-85"
                :style="{
                  backgroundColor: getCategoryMeta(ev.category).bg,
                  color: getCategoryMeta(ev.category).text,
                  borderLeft: `2px solid ${getCategoryMeta(ev.category).dot}`,
                }"
                :title="`${ev.title} — Klik untuk halaman detail, flyer & rundown`"
                @click.stop
              >
                {{ ev.title }}
              </NuxtLink>
              <p
                v-if="cell.events.length > 2"
                class="px-1 font-mono text-[10px] font-medium text-slate-500"
              >
                +{{ cell.events.length - 2 }} agenda lainnya
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Sidebar: Selected Month & Date Agenda (4 cols) -->
      <div class="flex min-w-0 flex-col rounded-xl border hairline bg-white lg:col-span-4">
        <div class="border-b hairline px-5 py-4">
          <p class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
            Agenda {{ MONTHS_ID[currentMonth] }} {{ currentYear }}
          </p>
          <div class="mt-1 flex items-baseline justify-between">
            <h4 class="text-base font-bold text-[#0B1829]">
              {{ monthEvents.length }} Program Terjadwal
            </h4>
            <span v-if="selectedDayEvents.length" class="font-mono text-[11px] text-slate-500">
              {{ selectedDayEvents.length }} pada tgl dipilih
            </span>
          </div>
        </div>

        <div class="custom-scrollbar max-h-[540px] flex-1 divide-y divide-slate-900/6 overflow-y-auto">
          <div v-if="monthEvents.length === 0" class="p-6 text-center">
            <CalendarIcon class="mx-auto h-8 w-8 text-slate-300" />
            <p class="mt-3 text-sm font-medium text-slate-600">
              Belum ada jadwal di {{ MONTHS_ID[currentMonth] }} {{ currentYear }}.
            </p>
            <p class="mt-1 text-xs text-slate-400">
              Pilih bulan lain atau lihat Matriks Tahunan untuk keseluruhan jadwal 2026–2027.
            </p>
            <button
              type="button"
              class="btn-secondary mt-4 !py-1.5 !px-3 !text-xs"
              @click="activeView = 'matrix'"
            >
              Buka Matriks Tahunan
            </button>
          </div>

          <article
            v-for="ev in monthEvents"
            :key="ev.id"
            class="group cursor-pointer p-4 transition-colors hover:bg-[#F7FBFF]"
            @click="openEventDetail(ev)"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
                :style="{
                  backgroundColor: getCategoryMeta(ev.category).bg,
                  color: getCategoryMeta(ev.category).text,
                }"
              >
                <span class="h-1.5 w-1.5 rounded-full" :style="{ backgroundColor: getCategoryMeta(ev.category).dot }" />
                {{ ev.category }}
              </span>
              <span class="font-mono text-[11px] font-medium tabular-nums text-slate-500">
                {{ formatDateRangeId(ev.startDate, ev.endDate) }}
              </span>
            </div>

            <NuxtLink :to="`/events/${ev.slug}`" class="block" @click.stop>
              <h5 class="mt-2 text-sm font-bold leading-snug text-[#0B1829] group-hover:text-[#0374C4]">
                {{ ev.title }}
              </h5>
            </NuxtLink>

            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span class="inline-flex items-center gap-1">
                <Building2 class="h-3.5 w-3.5 text-slate-400" />
                {{ ev.partner }}
              </span>
              <span class="font-mono text-[11px] text-slate-400">{{ ev.format }}</span>
            </div>

            <div
              v-if="ev.flyerImage || ev.rundown?.length || ev.speakers?.length"
              class="mt-2 flex flex-wrap items-center gap-1.5"
            >
              <span
                v-if="ev.flyerImage"
                class="inline-flex items-center gap-1 rounded bg-[#F0F9F9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800"
              >
                <ImageIcon class="h-3 w-3" />
                Flyer
              </span>
              <span
                v-if="ev.rundown?.length"
                class="inline-flex items-center gap-1 rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0374C4]"
              >
                <FileText class="h-3 w-3" />
                {{ ev.rundown.length }} Sesi Rundown
              </span>
              <span
                v-if="ev.speakers?.length"
                class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600"
              >
                {{ ev.speakers.length }} Narasumber
              </span>
            </div>

            <div class="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
              <span
                class="rounded px-2 py-0.5 font-heading text-[10px] font-semibold"
                :style="{
                  backgroundColor: getStatusMeta(ev.status).bg,
                  color: getStatusMeta(ev.status).text,
                }"
              >
                {{ getStatusMeta(ev.status).label }}
                <template v-if="ev.status === 'completed' && ev.registeredCount > 0">
                  · {{ ev.registeredCount }} peserta
                </template>
              </span>
              <div class="flex items-center gap-1.5">
                <a
                  :href="googleCalHref(ev)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="rounded border hairline p-1.5 text-slate-500 transition-colors hover:border-[#068FED] hover:text-[#0374C4]"
                  title="Tambahkan ke Google Calendar"
                  @click.stop
                >
                  <CalendarPlus class="h-3.5 w-3.5" />
                </a>
                <NuxtLink
                  :to="`/events/${ev.slug}`"
                  class="rounded border hairline px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#068FED] hover:text-[#0374C4]"
                  @click.stop
                >
                  Detail
                </NuxtLink>
                <button
                  v-if="ev.status !== 'completed' && ev.status !== 'cancelled'"
                  type="button"
                  class="rounded bg-[#068FED] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0374C4]"
                  @click.stop="registerForEvent(ev)"
                >
                  Daftar
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-if="compact" class="border-t hairline bg-[#FAFBFD] p-3.5">
          <NuxtLink
            to="/schedule"
            class="flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#0374C4] hover:underline"
          >
            Lihat Matriks Jadwal Lengkap 2026–2027
            <ArrowUpRight class="h-3.5 w-3.5" />
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- VIEW 2: YEARLY MATRIX (FAITHFUL TO EDUVERSEHEALTH.ID/SCHEDULE — #068FED Header & Yellow Status Badges) -->
    <div v-else-if="activeView === 'matrix'" class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <div>
          <h3 class="text-sm font-bold text-[#232323]">
            Matriks Jadwal Kegiatan {{ matrixYear }} (Jan – Des)
          </h3>
          <p class="text-xs text-[#54595F]">
            Klik slot tanggal untuk melihat detail pelatihan, menyimpan ke Google Calendar, atau mendaftar.
          </p>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            v-for="yr in [2026, 2027]"
            :key="yr"
            type="button"
            class="rounded-md px-3 py-1 font-heading text-xs font-semibold transition-colors"
            :class="matrixYear === yr ? 'bg-[#068FED] text-white' : 'border border-slate-200 text-[#54595F] hover:bg-slate-50'"
            @click="matrixYear = yr"
          >
            {{ yr }}
          </button>
        </div>
      </div>

      <div class="custom-scrollbar overflow-x-auto">
        <table class="w-full min-w-[980px] border-collapse text-left text-xs">
          <thead>
            <tr class="bg-[#068FED] text-white">
              <th class="sticky left-0 z-10 w-[320px] bg-[#068FED] px-4 py-3.5 font-heading text-[11px] font-semibold uppercase tracking-wider text-white">
                Program
              </th>
              <th
                v-for="mIdx in matrixMonths"
                :key="mIdx"
                class="min-w-[82px] px-2 py-3.5 text-center font-heading text-[11px] font-semibold uppercase tracking-wider text-white"
              >
                {{ MONTHS_SHORT_ID[mIdx] }}
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#068FED]/30">
            <tr v-if="matrixRows.length === 0">
              <td :colspan="matrixMonths.length + 1" class="px-6 py-10 text-center text-sm text-slate-500">
                Tidak ada jadwal tercatat untuk tahun {{ matrixYear }} dengan filter saat ini.
              </td>
            </tr>
            <tr
              v-for="(row, rIdx) in matrixRows"
              :key="row.key"
              :class="rIdx % 2 === 0 ? 'bg-[#F0F9FF]/60 hover:bg-[#E6F4FE]' : 'bg-white hover:bg-[#F0F9FF]'"
            >
              <td
                class="sticky left-0 z-10 px-4 py-3.5"
                :class="rIdx % 2 === 0 ? 'bg-[#F3FAFF]' : 'bg-white'"
              >
                <p class="font-heading text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {{ row.category }}
                </p>
                <p class="mt-0.5 font-heading text-xs font-bold uppercase leading-snug text-[#232323]">
                  {{ row.title }}
                </p>
                <p class="mt-0.5 text-[11px] text-[#54595F]">
                  {{ row.partner }} · {{ row.participantType }}
                </p>
              </td>
              <td
                v-for="mIdx in matrixMonths"
                :key="mIdx"
                class="px-1.5 py-2.5 text-center align-middle"
              >
                <div v-if="row.byMonth[mIdx]?.length" class="space-y-1.5">
                  <NuxtLink
                    v-for="ev in row.byMonth[mIdx]"
                    :key="ev.id"
                    :to="`/events/${ev.slug}`"
                    class="block w-full rounded px-1 py-1 text-center transition-transform hover:-translate-y-0.5"
                    :title="`${ev.title} — Lihat Detail, Flyer & Rundown`"
                  >
                    <span
                      class="inline-block whitespace-nowrap rounded px-1.5 py-0.5 font-heading text-[10px] font-bold"
                      :class="
                        ev.status === 'in-progress'
                          ? 'bg-[#FFE600] text-[#232323]'
                          : ev.status === 'scheduled'
                            ? 'bg-[#FFF066] text-[#232323]'
                            : ev.status === 'completed'
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : ev.status === 'cancelled'
                                ? 'bg-[#FEE2E2] text-[#B91C1C]'
                                : 'bg-[#FEF3C7] text-[#854D0E]'
                      "
                    >
                      {{
                        ev.status === 'in-progress'
                          ? 'In-Progress'
                          : ev.status === 'scheduled'
                            ? 'Terjadwal'
                            : ev.status === 'completed'
                              ? 'Selesai'
                              : ev.status === 'cancelled'
                                ? 'Batal'
                                : 'Planned'
                      }}
                    </span>
                    <span class="mt-1 block font-heading text-[11px] font-bold tabular-nums text-[#232323]">
                      {{ formatDaySpan(ev.startDate, ev.endDate) }}
                    </span>
                    <span
                      v-if="ev.status === 'in-progress' || ev.status === 'scheduled'"
                      class="mt-0.5 block font-heading text-[9px] font-bold uppercase tracking-wider text-[#068FED] hover:underline"
                    >
                      Detail &amp; Daftar
                    </span>
                    <span
                      v-else-if="ev.status === 'completed'"
                      class="mt-0.5 block font-heading text-[9px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Lihat Detail
                    </span>
                  </NuxtLink>
                </div>
                <span v-else class="text-slate-400">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- VIEW 3: AGENDA LIST -->
    <div v-else class="divide-y divide-slate-900/8 overflow-hidden rounded-xl border hairline bg-white">
      <div v-if="filteredEvents.length === 0" class="p-10 text-center text-sm text-slate-500">
        Tidak ada jadwal pelatihan sesuai filter pencarian Anda.
      </div>
      <div
        v-for="ev in filteredEvents"
        :key="ev.id"
        class="grid gap-4 p-4 transition-colors hover:bg-[#FAFBFD] sm:grid-cols-12 sm:items-center sm:p-5"
      >
        <!-- Date Block -->
        <div class="sm:col-span-3">
          <div class="inline-flex items-center gap-2 rounded-lg border hairline bg-[#FAFBFD] px-3 py-2">
            <CalendarIcon class="h-4 w-4 text-[#068FED]" />
            <div>
              <p class="font-mono text-xs font-bold tabular-nums text-[#0B1829]">
                {{ formatDateRangeId(ev.startDate, ev.endDate) }}
              </p>
              <p class="font-mono text-[10px] text-slate-500">
                {{ ev.startTime }} – {{ ev.endTime }} WIB
              </p>
            </div>
          </div>
        </div>

        <!-- Info -->
        <div class="sm:col-span-6">
          <div class="flex flex-wrap items-center gap-2">
            <span
              class="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
              :style="{
                backgroundColor: getCategoryMeta(ev.category).bg,
                color: getCategoryMeta(ev.category).text,
              }"
            >
              {{ ev.category }}
            </span>
            <span
              class="rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
              :style="{
                backgroundColor: getStatusMeta(ev.status).bg,
                color: getStatusMeta(ev.status).text,
              }"
            >
              {{ getStatusMeta(ev.status).label }}
            </span>
            <span class="font-mono text-[10px] text-slate-400">{{ ev.format }} · {{ ev.participantType }}</span>
          </div>

          <NuxtLink
            :to="`/events/${ev.slug}`"
            class="mt-1.5 block text-left text-base font-bold leading-snug text-[#0B1829] hover:text-[#0374C4]"
          >
            {{ ev.title }}
          </NuxtLink>

          <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span class="inline-flex items-center gap-1">
              <Building2 class="h-3.5 w-3.5 text-slate-400" />
              {{ ev.partner }}
            </span>
            <span class="inline-flex items-center gap-1">
              <MapPin class="h-3.5 w-3.5 text-slate-400" />
              {{ ev.location }}
            </span>
          </div>

          <div
            v-if="ev.flyerImage || ev.rundown?.length || ev.speakers?.length"
            class="mt-2 flex flex-wrap items-center gap-1.5"
          >
            <span
              v-if="ev.flyerImage"
              class="inline-flex items-center gap-1 rounded bg-[#F0F9F9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800"
            >
              <ImageIcon class="h-3 w-3" />
              Flyer Resmi
            </span>
            <span
              v-if="ev.rundown?.length"
              class="inline-flex items-center gap-1 rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0374C4]"
            >
              <FileText class="h-3 w-3" />
              {{ ev.rundown.length }} Sesi Rundown
            </span>
            <span
              v-if="ev.speakers?.length"
              class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600"
            >
              {{ ev.speakers.length }} Narasumber
            </span>
          </div>
        </div>

        <!-- Price / SKP & CTAs -->
        <div class="flex flex-wrap items-center justify-between gap-2 sm:col-span-3 sm:flex-col sm:items-end">
          <div class="sm:text-right">
            <p class="font-mono text-xs font-bold tabular-nums text-[#0B1829]">
              {{ ev.price > 0 ? formatIdr(ev.price) : ev.skpInfo }}
            </p>
            <p v-if="ev.kodeRekap" class="mt-0.5 font-mono text-[10px] text-slate-400">
              {{ ev.kodeRekap }} · {{ ev.registeredCount }}/{{ ev.quota }} peserta
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <a
              :href="googleCalHref(ev)"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary !py-1.5 !px-2.5 !text-[11px]"
              title="Tambahkan ke Google Calendar"
            >
              <CalendarPlus class="h-3.5 w-3.5 text-[#068FED]" />
              Cal
            </a>
            <NuxtLink
              :to="`/events/${ev.slug}`"
              class="btn-secondary !py-1.5 !px-3 !text-[11px]"
            >
              Detail
            </NuxtLink>
            <button
              v-if="ev.status !== 'completed' && ev.status !== 'cancelled'"
              type="button"
              class="btn-primary !py-1.5 !px-3 !text-[11px]"
              @click="registerForEvent(ev)"
            >
              Daftar
            </button>
          </div>
        </div>
      </div>
    </div>

    <GoogleSubscribeModal :open="subscribeOpen" @close="subscribeOpen = false" />
  </div>
</template>

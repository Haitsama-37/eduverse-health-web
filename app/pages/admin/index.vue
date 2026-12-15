<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  BookOpen,
  Calendar,
  CalendarPlus,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FolderOpen,
  HelpCircle,
  LayoutTemplate,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Users,
} from 'lucide-vue-next'
import type { EventRegistration, SiteContentData, TrainingEvent } from '#shared/types/eduverse'
import {
  TRAINING_CATEGORIES,
  buildGoogleCalendarTemplateUrl,
  formatDateRangeId,
  formatIdr,
  getCategoryMeta,
  getStatusMeta,
} from '#shared/utils/calendar'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useSeoMeta({
  title: 'Admin Full CMS & Kalender Dinamis — Eduverse Health',
})

type AdminTab =
  | 'events'
  | 'sheets'
  | 'google'
  | 'registrations'
  | 'programs'
  | 'news'
  | 'home-about'
  | 'board-faq'
  | 'settings-legal'

const config = useRuntimeConfig()
const activeTab = ref<AdminTab>('events')
const search = ref('')
const filterCategory = ref('all')
const filterSource = ref('all')

const modalOpen = ref(false)
const editingEvent = ref<TrainingEvent | null>(null)

const { data: adminEventsRes, refresh: refreshEvents } = await useFetch('/api/admin/events', {
  key: 'admin-events-list',
})
const { data: googleRes, refresh: refreshGoogle } = await useFetch('/api/admin/google-calendar', {
  key: 'admin-google-cfg',
})
const { data: sheetsRes, refresh: refreshSheets } = await useFetch('/api/admin/google-sheets', {
  key: 'admin-sheets-cfg',
})
const { data: regsRes, refresh: refreshRegs } = await useFetch('/api/admin/registrations', {
  key: 'admin-registrations',
})
const { data: cmsRes, refresh: refreshCms } = await useFetch<{ content: SiteContentData }>('/api/admin/content', {
  key: 'admin-cms-content',
})

const events = computed<TrainingEvent[]>(() => adminEventsRes.value?.events || [])
const stats = computed(() => adminEventsRes.value?.stats || {
  total: 0,
  published: 0,
  scheduled: 0,
  completed: 0,
  sheetsSynced: 0,
  googleSynced: 0,
  registrations: 0,
  pendingRegistrations: 0,
})
const registrations = computed<EventRegistration[]>(() => regsRes.value?.registrations || [])
const cms = computed<SiteContentData | null>(() => cmsRes.value?.content || null)

const filteredEvents = computed(() => {
  return events.value.filter((ev) => {
    if (filterCategory.value !== 'all' && ev.category !== filterCategory.value) return false
    if (filterSource.value !== 'all' && ev.source !== filterSource.value) return false
    if (search.value.trim()) {
      const q = search.value.trim().toLowerCase()
      if (!`${ev.title} ${ev.partner} ${ev.location} ${ev.category} ${ev.kodeRekap || ''} ${ev.regNumber || ''}`.toLowerCase().includes(q)) return false
    }
    return true
  })
})

const navTabs = computed(() => [
  { id: 'events' as const, label: 'Jadwal Event', count: events.value.length, icon: Calendar },
  { id: 'sheets' as const, label: 'Google Sheets', count: stats.value.sheetsSynced, icon: FileSpreadsheet },
  { id: 'google' as const, label: 'Google Calendar', count: null, icon: CalendarPlus },
  { id: 'registrations' as const, label: 'Pendaftar', count: registrations.value.length, icon: Users },
  { id: 'programs' as const, label: 'Program & Silabus', count: cms.value?.programs.length || 0, icon: BookOpen },
  { id: 'news' as const, label: 'Berita & Artikel', count: cms.value?.news.length || 0, icon: Newspaper },
  { id: 'home-about' as const, label: 'Hero, About & CTA', count: null, icon: LayoutTemplate },
  { id: 'board-faq' as const, label: 'Board & FAQ', count: null, icon: HelpCircle },
  { id: 'settings-legal' as const, label: 'Kontak & Legal', count: null, icon: Settings },
])

async function refreshAll() {
  await Promise.all([refreshEvents(), refreshSheets(), refreshGoogle(), refreshRegs(), refreshCms()])
}

function openCreateModal() {
  editingEvent.value = null
  modalOpen.value = true
}

function openEditModal(ev: TrainingEvent) {
  editingEvent.value = ev
  modalOpen.value = true
}

async function duplicateEvent(ev: TrainingEvent) {
  await $fetch('/api/admin/events', {
    method: 'POST',
    body: {
      title: `${ev.title} (Copy)`,
      category: ev.category,
      status: 'planned',
      participantType: ev.participantType,
      format: ev.format,
      startDate: ev.startDate,
      endDate: ev.endDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      timezone: ev.timezone,
      location: ev.location,
      partner: ev.partner,
      price: ev.price,
      quota: ev.quota,
      registeredCount: 0,
      skpInfo: ev.skpInfo,
      summary: ev.summary,
      description: ev.description,
      programSlug: ev.programSlug || '',
      bannerImage: ev.bannerImage || '',
      registrationUrl: ev.registrationUrl || '',
      featured: false,
      published: false,
    },
  })
  await refreshEvents()
}

async function deleteEvent(ev: TrainingEvent) {
  if (import.meta.client && !window.confirm(`Hapus event "${ev.title}"?`)) return
  await $fetch(`/api/admin/events/${ev.id}`, { method: 'DELETE' })
  await refreshEvents()
}
</script>

<template>
  <div class="space-y-6">
    <!-- Top Header & Quick Actions -->
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
          Full Dynamic CMS · Nuxt 4 Studio
        </span>
        <h1 class="mt-0.5 text-2xl font-extrabold tracking-[-0.02em] text-[#0B1829]">
          Eduverse Health Control Panel
        </h1>
        <p class="mt-1 text-sm text-slate-500">
          Kelola seluruh isi website secara dinamis: Kalender Pelatihan, Google Calendar Sync, Program &amp; Silabus, Berita, Hero, About Us, Board, FAQ, hingga Kontak &amp; Legal.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="btn-secondary !py-2 !px-3.5 !text-xs" @click="refreshAll">
          <RefreshCw class="h-3.5 w-3.5" />
          Refresh
        </button>
        <button type="button" class="btn-primary !py-2 !px-4 !text-xs" @click="openCreateModal">
          <Plus class="h-4 w-4" />
          Tambah Event
        </button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div class="rounded-xl border hairline bg-white p-4">
        <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Event Kalender</p>
        <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0B1829]">{{ stats.total }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ stats.scheduled }} terjadwal · {{ stats.completed }} selesai</p>
      </div>
      <div class="rounded-xl border hairline bg-white p-4">
        <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Program &amp; Berita</p>
        <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#0374C4]">
          {{ (cms?.programs.length || 0) }} / {{ (cms?.news.length || 0) }}
        </p>
        <p class="mt-1 text-xs text-slate-500">Program sertifikasi &amp; artikel</p>
      </div>
      <div class="rounded-xl border hairline bg-white p-4">
        <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Google Sheets Sync</p>
        <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-emerald-700">{{ stats.sheetsSynced }}</p>
        <p class="mt-1 text-xs text-slate-500">
          Rekap Kegiatan 2026–2027 · Feed .ics Aktif
        </p>
      </div>
      <div class="rounded-xl border hairline bg-white p-4">
        <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">Pendaftar Masuk</p>
        <p class="mt-1.5 font-mono text-2xl font-bold tabular-nums text-[#8A5E26]">{{ stats.registrations }}</p>
        <p class="mt-1 text-xs text-slate-500">{{ stats.pendingRegistrations }} menunggu konfirmasi</p>
      </div>
    </div>

    <!-- Full CMS Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b hairline pb-3">
      <button
        v-for="tab in navTabs"
        :key="tab.id"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors"
        :class="
          activeTab === tab.id
            ? 'bg-[#0B1829] text-white'
            : 'border hairline bg-white text-slate-600 hover:border-[#068FED]/50 hover:text-[#0B1829]'
        "
        @click="activeTab = tab.id"
      >
        <component :is="tab.icon" class="h-3.5 w-3.5" />
        {{ tab.label }}
        <span
          v-if="tab.count !== null"
          class="rounded px-1.5 py-0.5 font-mono text-[10px]"
          :class="activeTab === tab.id ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'"
        >
          {{ tab.count }}
        </span>
      </button>
    </div>

    <!-- TAB 1: EVENTS CRUD TABLE -->
    <div v-if="activeTab === 'events'" class="space-y-4">
      <div class="flex flex-col gap-3 rounded-xl border hairline bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="relative flex-1 sm:max-w-sm">
          <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="search"
            placeholder="Cari judul, mitra, lokasi..."
            class="w-full rounded-lg border hairline bg-[#FAFBFD] py-2 pl-9 pr-3 text-xs focus:border-[#068FED] focus:bg-white focus:outline-none"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <select
            v-model="filterCategory"
            class="rounded-lg border hairline bg-[#FAFBFD] px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">Semua Kategori</option>
            <option v-for="c in TRAINING_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </select>

          <select
            v-model="filterSource"
            class="rounded-lg border hairline bg-[#FAFBFD] px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">Semua Sumber</option>
            <option value="google-sheets">Google Sheets Rekap</option>
            <option value="manual">Manual Admin</option>
            <option value="google-calendar">Google Calendar</option>
            <option value="ics-import">Import .ics</option>
          </select>
          <button
            type="button"
            class="btn-secondary !py-2 !px-3 !text-xs"
            @click="activeTab = 'sheets'"
          >
            <FileSpreadsheet class="h-3.5 w-3.5 text-emerald-700" />
            Sync Sheet
          </button>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border hairline bg-white">
        <div class="custom-scrollbar overflow-x-auto">
          <table class="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr class="border-b hairline bg-[#FAFBFD] font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <th class="px-4 py-3">Tanggal</th>
                <th class="px-4 py-3">Program &amp; Lokasi</th>
                <th class="px-4 py-3">Kategori &amp; Status</th>
                <th class="px-4 py-3">Investasi &amp; Kuota</th>
                <th class="px-4 py-3">Sumber</th>
                <th class="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-900/6">
              <tr v-if="filteredEvents.length === 0">
                <td colspan="6" class="px-6 py-10 text-center text-sm text-slate-500">
                  Tidak ada event ditemukan.
                </td>
              </tr>
              <tr v-for="ev in filteredEvents" :key="ev.id" class="hover:bg-[#FAFBFD]">
                <td class="whitespace-nowrap px-4 py-3.5 align-top">
                  <p class="font-mono font-bold tabular-nums text-[#0B1829]">
                    {{ formatDateRangeId(ev.startDate, ev.endDate) }}
                  </p>
                  <p class="mt-0.5 font-mono text-[10px] text-slate-400">
                    {{ ev.startTime }} – {{ ev.endTime }} WIB
                  </p>
                </td>
                <td class="max-w-xs px-4 py-3.5 align-top">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span v-if="ev.kodeRekap" class="rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0374C4]">
                      {{ ev.kodeRekap }}
                    </span>
                    <span v-if="!ev.published" class="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-slate-600">
                      Draft
                    </span>
                    <span v-if="ev.featured" class="rounded bg-[#FBF4EA] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#8A5E26]">
                      Featured
                    </span>
                  </div>
                  <p class="mt-0.5 font-bold leading-snug text-[#0B1829]">{{ ev.title }}</p>
                  <p class="mt-0.5 text-[11px] text-slate-500">
                    {{ ev.partner }} · {{ ev.format }}
                    <span v-if="ev.regNumber" class="font-mono text-[10px] text-slate-400"> · {{ ev.regNumber }}</span>
                  </p>
                  <div
                    v-if="ev.flyerImage || ev.rundown?.length || ev.speakers?.length"
                    class="mt-1.5 flex flex-wrap items-center gap-1"
                  >
                    <span
                      v-if="ev.flyerImage"
                      class="rounded bg-[#F0F9F9] px-1.5 py-0.5 font-mono text-[9px] font-bold text-teal-800"
                    >
                      Flyer
                    </span>
                    <span
                      v-if="ev.rundown?.length"
                      class="rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0374C4]"
                    >
                      {{ ev.rundown.length }} sesi
                    </span>
                    <span
                      v-if="ev.speakers?.length"
                      class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-600"
                    >
                      {{ ev.speakers.length }} speaker
                    </span>
                  </div>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 align-top">
                  <span
                    class="inline-block rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
                    :style="{
                      backgroundColor: getCategoryMeta(ev.category).bg,
                      color: getCategoryMeta(ev.category).text,
                    }"
                  >
                    {{ ev.category }}
                  </span>
                  <div class="mt-1.5">
                    <span
                      class="inline-block rounded px-2 py-0.5 font-mono text-[10px] font-semibold"
                      :style="{
                        backgroundColor: getStatusMeta(ev.status).bg,
                        color: getStatusMeta(ev.status).text,
                      }"
                    >
                      {{ getStatusMeta(ev.status).label }}
                    </span>
                  </div>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 align-top font-mono tabular-nums">
                  <p class="font-semibold text-[#0B1829]">{{ formatIdr(ev.price) }}</p>
                  <p class="mt-0.5 text-[11px] text-slate-500">{{ ev.registeredCount }} / {{ ev.quota }} peserta</p>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 align-top">
                  <span class="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                    {{ ev.source }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-4 py-3.5 align-top text-right">
                  <div class="inline-flex items-center gap-1">
                    <a
                      :href="`/events/${ev.slug}`"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-md border hairline p-1.5 text-[#0374C4] hover:border-[#068FED] hover:bg-[#EEF7FE]"
                      title="Buka Halaman Landing Event (/events/...)"
                    >
                      <Eye class="h-3.5 w-3.5" />
                    </a>
                    <a
                      v-if="ev.driveFolderUrl"
                      :href="ev.driveFolderUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-md border hairline p-1.5 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-50"
                      title="Buka Folder Arsip KAK & Reg di Google Drive"
                    >
                      <FolderOpen class="h-3.5 w-3.5" />
                    </a>
                    <a
                      :href="buildGoogleCalendarTemplateUrl(ev, config.public.siteUrl)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-md border hairline p-1.5 text-slate-500 hover:border-[#068FED] hover:text-[#0374C4]"
                      title="Push / Buka di Google Calendar"
                    >
                      <ExternalLink class="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      class="rounded-md border hairline p-1.5 text-slate-500 hover:border-[#068FED] hover:text-[#0374C4]"
                      title="Duplikasi Event"
                      @click="duplicateEvent(ev)"
                    >
                      <Copy class="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      class="rounded-md border hairline p-1.5 text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
                      title="Edit Event"
                      @click="openEditModal(ev)"
                    >
                      <Edit3 class="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      class="rounded-md border hairline p-1.5 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                      title="Hapus Event"
                      @click="deleteEvent(ev)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- TAB 2: GOOGLE SHEETS SYNC -->
    <AdminGoogleSheetsPanel
      v-else-if="activeTab === 'sheets'"
      :config="sheetsRes?.config || null"
      :webhook-url="sheetsRes?.webhookUrl || '/api/webhooks/google-sheets'"
      :apps-script-code="sheetsRes?.appsScriptCode || ''"
      :stats="sheetsRes?.stats"
      @synced="refreshAll"
    />

    <!-- TAB 3: GOOGLE CALENDAR -->
    <AdminGoogleCalendarPanel
      v-else-if="activeTab === 'google'"
      :config="googleRes?.config || null"
      :feed-url="googleRes?.feedUrl || '/api/calendar/events.ics'"
      @synced="refreshAll"
    />

    <!-- TAB 4: REGISTRATIONS & LMS ENROLLMENT -->
    <AdminRegistrationsPanel
      v-else-if="activeTab === 'registrations'"
      :registrations="registrations"
      :events="events"
      :brand-name="cms?.siteInfo.brandName"
      @updated="refreshAll"
    />

    <!-- TAB 4: PROGRAMS & SYLLABI -->
    <AdminProgramsPanel
      v-else-if="activeTab === 'programs' && cms"
      :programs="cms.programs"
      @saved="refreshAll"
    />

    <!-- TAB 5: NEWS & ARTICLES -->
    <AdminNewsPanel
      v-else-if="activeTab === 'news' && cms"
      :articles="cms.news"
      @saved="refreshAll"
    />

    <!-- TAB 6: HERO, ABOUT, WHY CHOOSE & CTA -->
    <AdminHomeAboutPanel
      v-else-if="activeTab === 'home-about' && cms"
      :hero="cms.hero"
      :about="cms.about"
      :why-choose="cms.whyChoose"
      :corporate-cta="cms.corporateCta"
      @saved="refreshAll"
    />

    <!-- TAB 7: BOARD & FAQ -->
    <AdminBoardFaqPanel
      v-else-if="activeTab === 'board-faq' && cms"
      :board="cms.board"
      :faqs="cms.faqs"
      @saved="refreshAll"
    />

    <!-- TAB 8: SITE SETTINGS, PAYMENTS & LEGAL -->
    <AdminSettingsLegalPanel
      v-else-if="activeTab === 'settings-legal' && cms"
      :site-info="cms.siteInfo"
      :payment-methods="cms.paymentMethods"
      :legal="cms.legal"
      @saved="refreshAll"
    />

    <AdminEventModal
      :open="modalOpen"
      :event="editingEvent"
      :programs="cms?.programs || []"
      @close="modalOpen = false"
      @saved="refreshAll"
    />
  </div>
</template>

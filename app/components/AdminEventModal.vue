<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  ListOrdered,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-vue-next'
import type { ProgramItem, TrainingEvent } from '#shared/types/eduverse'
import { EVENT_STATUSES, TRAINING_CATEGORIES } from '#shared/utils/calendar'

const props = defineProps<{
  open: boolean
  event: TrainingEvent | null
  programs?: ProgramItem[]
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

type ModalTab = 'utama' | 'media' | 'rundown' | 'narasumber'

const activeTab = ref<ModalTab>('utama')
const saving = ref(false)
const errorMsg = ref('')

const form = reactive({
  title: '',
  theme: '',
  category: 'Certification' as TrainingEvent['category'],
  status: 'scheduled' as TrainingEvent['status'],
  participantType: 'Individual' as TrainingEvent['participantType'],
  format: 'Hybrid' as TrainingEvent['format'],
  startDate: '2026-12-20',
  endDate: '2026-12-22',
  startTime: '08:00',
  endTime: '16:30',
  location: 'Eduverse Health Training Center, Yogyakarta',
  partner: 'RS PKU Muhammadiyah Gamping',
  price: 0,
  quota: 30,
  registeredCount: 0,
  skpInfo: 'SKP Kemenkes RI — Terakreditasi A Paripurna',
  summary: '',
  description: '',
  programSlug: '',
  bannerImage: '',
  flyerImage: '',
  brochureUrl: '',
  registrationUrl: '',
  kodeRekap: '',
  regNumber: '',
  activityType: '',
  jplJep: '',
  driveFolderUrl: '',
  featured: false,
  published: true,
})

interface SpeakerDraft {
  name: string
  role: string
  institution: string
  topic: string
  photo: string
}

interface RundownDraft {
  day: string
  time: string
  title: string
  description: string
  speaker: string
  credit: string
}

const speakersList = ref<SpeakerDraft[]>([])
const rundownList = ref<RundownDraft[]>([])
const objectivesText = ref('')
const benefitsText = ref('')
const targetProfessionsText = ref('')
const requirementsText = ref('')

const presetFlyers = [
  { label: 'Tanpa Flyer', value: '' },
  { label: 'Flyer BTCLS Angkatan 2', value: '/images/events/flyer-btcls-batch2.webp' },
  { label: 'Banner Workshop PPRA', value: '/images/events/banner-ppra-2026.webp' },
  { label: 'Banner Emergency', value: '/images/events/banner-v1.webp' },
  { label: 'Banner BTCLS Umum', value: '/images/events/banner-v2.webp' },
  { label: 'Banner Conference', value: '/images/events/banner-v3.webp' },
]

function linesToArray(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)
}

function arrayToLines(arr?: string[]): string {
  return (arr || []).join('\n')
}

function addRundownRow() {
  const lastDay = rundownList.value[rundownList.value.length - 1]?.day || 'Hari 1'
  rundownList.value.push({
    day: lastDay,
    time: '08:00 – 09:00 WIB',
    title: '',
    description: '',
    speaker: '',
    credit: '',
  })
}

function removeRundownRow(idx: number) {
  rundownList.value.splice(idx, 1)
}

function moveRundownRow(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= rundownList.value.length) return
  const next = [...rundownList.value]
  const currentItem = next[idx]!
  next[idx] = next[target]!
  next[target] = currentItem
  rundownList.value = next
}

function addSpeakerRow() {
  speakersList.value.push({
    name: '',
    role: 'Narasumber',
    institution: '',
    topic: '',
    photo: '',
  })
}

function removeSpeakerRow(idx: number) {
  speakersList.value.splice(idx, 1)
}

watch(
  () => [props.open, props.event] as const,
  ([isOpen, ev]) => {
    if (!isOpen) return
    activeTab.value = 'utama'
    errorMsg.value = ''
    if (ev) {
      form.title = ev.title
      form.theme = ev.theme || ''
      form.category = ev.category
      form.status = ev.status
      form.participantType = ev.participantType
      form.format = ev.format
      form.startDate = ev.startDate
      form.endDate = ev.endDate
      form.startTime = ev.startTime || '08:00'
      form.endTime = ev.endTime || '16:30'
      form.location = ev.location
      form.partner = ev.partner
      form.price = ev.price
      form.quota = ev.quota
      form.registeredCount = ev.registeredCount
      form.skpInfo = ev.skpInfo
      form.summary = ev.summary
      form.description = ev.description
      form.programSlug = ev.programSlug || ''
      form.bannerImage = ev.bannerImage || ''
      form.flyerImage = ev.flyerImage || ''
      form.brochureUrl = ev.brochureUrl || ''
      form.registrationUrl = ev.registrationUrl || ''
      form.kodeRekap = ev.kodeRekap || ''
      form.regNumber = ev.regNumber || ''
      form.activityType = ev.activityType || ''
      form.jplJep = ev.jplJep || ''
      form.driveFolderUrl = ev.driveFolderUrl || ''
      form.featured = ev.featured
      form.published = ev.published

      speakersList.value = (ev.speakers || []).map(s => ({
        name: s.name,
        role: s.role || 'Narasumber',
        institution: s.institution || '',
        topic: s.topic || '',
        photo: s.photo || '',
      }))
      rundownList.value = (ev.rundown || []).map(r => ({
        day: r.day || '',
        time: r.time || '',
        title: r.title || '',
        description: r.description || '',
        speaker: r.speaker || '',
        credit: r.credit || '',
      }))
      objectivesText.value = arrayToLines(ev.objectives)
      benefitsText.value = arrayToLines(ev.benefits)
      targetProfessionsText.value = arrayToLines(ev.targetProfessions)
      requirementsText.value = arrayToLines(ev.requirements)
    } else {
      form.title = ''
      form.theme = ''
      form.category = 'Certification'
      form.status = 'scheduled'
      form.participantType = 'Individual'
      form.format = 'Hybrid'
      form.startDate = '2026-12-20'
      form.endDate = '2026-12-22'
      form.startTime = '08:00'
      form.endTime = '16:30'
      form.location = 'Eduverse Health Training Center, Yogyakarta'
      form.partner = 'RS PKU Muhammadiyah Gamping'
      form.price = 0
      form.quota = 30
      form.registeredCount = 0
      form.skpInfo = 'SKP Kemenkes RI — Terakreditasi A Paripurna'
      form.summary = ''
      form.description = ''
      form.programSlug = ''
      form.bannerImage = ''
      form.flyerImage = ''
      form.brochureUrl = ''
      form.registrationUrl = ''
      form.kodeRekap = ''
      form.regNumber = ''
      form.activityType = ''
      form.jplJep = ''
      form.driveFolderUrl = ''
      form.featured = false
      form.published = true

      speakersList.value = []
      rundownList.value = []
      objectivesText.value = ''
      benefitsText.value = ''
      targetProfessionsText.value = ''
      requirementsText.value = ''
    }
  },
  { immediate: true },
)

async function handleSave() {
  errorMsg.value = ''
  saving.value = true
  try {
    const cleanSpeakers = speakersList.value
      .map(s => ({
        name: s.name.trim(),
        role: s.role.trim() || 'Narasumber',
        institution: s.institution.trim(),
        topic: s.topic?.trim() || '',
        photo: s.photo?.trim() || '',
      }))
      .filter(s => s.name.length >= 2)

    const cleanRundown = rundownList.value
      .map(r => ({
        day: r.day?.trim() || '',
        time: r.time.trim(),
        title: r.title.trim(),
        description: r.description?.trim() || '',
        speaker: r.speaker?.trim() || '',
        credit: r.credit?.trim() || '',
      }))
      .filter(r => r.time.length > 0 && r.title.length > 0)

    const payload = {
      ...form,
      timezone: 'Asia/Jakarta',
      price: Number(form.price) || 0,
      quota: Number(form.quota) || 30,
      registeredCount: Number(form.registeredCount) || 0,
      objectives: linesToArray(objectivesText.value),
      benefits: linesToArray(benefitsText.value),
      targetProfessions: linesToArray(targetProfessionsText.value),
      requirements: linesToArray(requirementsText.value),
      speakers: cleanSpeakers,
      rundown: cleanRundown,
    }

    if (props.event) {
      await $fetch(`/api/admin/events/${props.event.id}`, {
        method: 'PUT',
        body: payload,
      })
    } else {
      await $fetch('/api/admin/events', {
        method: 'POST',
        body: payload,
      })
    }
    emit('saved')
    emit('close')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || 'Gagal menyimpan event.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      @click.self="emit('close')"
    >
      <div class="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border hairline bg-white shadow-2xl">
        <!-- Sticky Top Header -->
        <div class="flex items-center justify-between gap-3 border-b hairline bg-white px-6 py-4">
          <div class="min-w-0">
            <p class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
              {{ props.event ? 'Edit Event & Micro-Landing Page' : 'Buat Event Pelatihan Baru' }}
            </p>
            <h3 class="mt-0.5 truncate text-lg font-bold text-[#0B1829]">
              {{ props.event ? props.event.title : 'Tambah Jadwal ke Kalender Dinamis' }}
            </h3>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <a
              v-if="props.event"
              :href="`/events/${props.event.slug}`"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary !py-1.5 !px-3 !text-xs"
            >
              <ExternalLink class="h-3.5 w-3.5 text-[#068FED]" />
              Preview Halaman
            </a>
            <button
              type="button"
              class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup modal"
              @click="emit('close')"
            >
              <X class="h-5 w-5" />
            </button>
          </div>
        </div>

        <!-- Tab Navigation Bar -->
        <div class="flex flex-wrap items-center gap-1.5 border-b hairline bg-[#FAFBFD] px-6 py-2.5">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="activeTab === 'utama' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:bg-white hover:text-[#0B1829]'"
            @click="activeTab = 'utama'"
          >
            <FileText class="h-3.5 w-3.5" />
            Info Utama
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="activeTab === 'media' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:bg-white hover:text-[#0B1829]'"
            @click="activeTab = 'media'"
          >
            <ImageIcon class="h-3.5 w-3.5" />
            Flyer &amp; Dokumen
            <span
              v-if="form.flyerImage"
              class="rounded px-1.5 py-0.5 font-mono text-[10px]"
              :class="activeTab === 'media' ? 'bg-white/20 text-white' : 'bg-teal-100 text-teal-800'"
            >
              Ada
            </span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="activeTab === 'rundown' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:bg-white hover:text-[#0B1829]'"
            @click="activeTab = 'rundown'"
          >
            <ListOrdered class="h-3.5 w-3.5" />
            Rundown Acara
            <span
              class="rounded px-1.5 py-0.5 font-mono text-[10px]"
              :class="activeTab === 'rundown' ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'"
            >
              {{ rundownList.length }}
            </span>
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="activeTab === 'narasumber' ? 'bg-[#0B1829] text-white' : 'text-slate-600 hover:bg-white hover:text-[#0B1829]'"
            @click="activeTab = 'narasumber'"
          >
            <Users class="h-3.5 w-3.5" />
            Narasumber &amp; Detail
            <span
              class="rounded px-1.5 py-0.5 font-mono text-[10px]"
              :class="activeTab === 'narasumber' ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'"
            >
              {{ speakersList.length }}
            </span>
          </button>
        </div>

        <!-- Scrollable Form Body -->
        <form class="flex min-h-0 flex-1 flex-col" @submit.prevent="handleSave">
          <div class="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
            <div
              v-if="errorMsg"
              class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {{ errorMsg }}
            </div>

            <!-- TAB 1: INFO UTAMA -->
            <div v-show="activeTab === 'utama'" class="grid gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Judul Event / Pelatihan *</label>
                <input
                  v-model="form.title"
                  type="text"
                  required
                  placeholder="Contoh: Workshop Etik Dasar dan Lanjut (EDL) serta Good Clinical Practice (GCP)"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Tema / Subjudul Kegiatan (Hero Landing Page)</label>
                <input
                  v-model="form.theme"
                  type="text"
                  placeholder="Contoh: Transforming Healthcare Value through Strategic Economics & Clinical Governance"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Kategori *</label>
                <select
                  v-model="form.category"
                  class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option v-for="c in TRAINING_CATEGORIES" :key="c" :value="c">{{ c }}</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Status Jadwal</label>
                <select
                  v-model="form.status"
                  class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option v-for="st in EVENT_STATUSES" :key="st" :value="st">{{ st }}</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Tanggal Mulai *</label>
                <input
                  v-model="form.startDate"
                  type="date"
                  required
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Tanggal Selesai *</label>
                <input
                  v-model="form.endDate"
                  type="date"
                  required
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Jam Mulai (WIB)</label>
                <input
                  v-model="form.startTime"
                  type="time"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Jam Selesai (WIB)</label>
                <input
                  v-model="form.endTime"
                  type="time"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Format Pelaksanaan</label>
                <select
                  v-model="form.format"
                  class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option value="Hybrid">Hybrid</option>
                  <option value="Offline">Offline</option>
                  <option value="Online">Online</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Tipe Peserta</label>
                <select
                  v-model="form.participantType"
                  class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option value="Individual">Individual</option>
                  <option value="Corporate">Corporate</option>
                  <option value="Individual/Tim">Individual/Tim</option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Lokasi / Link Platform Umum *</label>
                <input
                  v-model="form.location"
                  type="text"
                  required
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Mitra Penyelenggara</label>
                <input
                  v-model="form.partner"
                  type="text"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Info SKP / Akreditasi</label>
                <input
                  v-model="form.skpInfo"
                  type="text"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Biaya / Investasi (IDR, 0 = Gratis / Hubungi Kami)</label>
                <input
                  v-model.number="form.price"
                  type="number"
                  min="0"
                  step="50000"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">Kuota</label>
                  <input
                    v-model.number="form.quota"
                    type="number"
                    min="1"
                    class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">Terdaftar</label>
                  <input
                    v-model.number="form.registeredCount"
                    type="number"
                    min="0"
                    class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Tautkan ke Halaman Silabus (Opsional)</label>
                <select
                  v-model="form.programSlug"
                  class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option value="">Tidak ditautkan</option>
                  <option v-for="p in (props.programs || [])" :key="p.slug" :value="p.slug">{{ p.title }}</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">Jenis Kegiatan</label>
                  <input
                    v-model="form.activityType"
                    type="text"
                    placeholder="Workshop / Webinar / Pelatihan"
                    class="w-full rounded-lg border hairline px-3 py-2 text-xs focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">Beban JPL / JEP</label>
                  <input
                    v-model="form.jplJep"
                    type="text"
                    placeholder="16 JEP / 56 JPL"
                    class="w-full rounded-lg border hairline px-3 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Kode Rekap (Spreadsheet)</label>
                <input
                  v-model="form.kodeRekap"
                  type="text"
                  placeholder="EDU-2027-27"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">No. Registrasi SIAKPEL</label>
                <input
                  v-model="form.regNumber"
                  type="text"
                  placeholder="67640/F.V/REG-KT.03.02/2026"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Link Folder Drive Arsip (Privat Khusus Admin)</label>
                <input
                  v-model="form.driveFolderUrl"
                  type="url"
                  placeholder="https://drive.google.com/drive/folders/..."
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Ringkasan Singkat</label>
                <input
                  v-model="form.summary"
                  type="text"
                  placeholder="1–2 kalimat ringkasan untuk kartu kalender & Google Calendar..."
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Lengkap (Bagian Tentang Kegiatan)</label>
                <textarea
                  v-model="form.description"
                  rows="4"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div class="flex flex-wrap items-center gap-6 sm:col-span-2">
                <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input v-model="form.published" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
                  Tampilkan di Kalender Publik &amp; Feed .ics
                </label>
                <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input v-model="form.featured" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
                  Tampilkan di Section "Upcoming Events" Homepage
                </label>
              </div>
            </div>

            <!-- TAB 2: FLYER & DOKUMEN -->
            <div v-show="activeTab === 'media'" class="space-y-5">
              <div class="rounded-xl border hairline bg-[#FAFBFD] p-4">
                <AdminImageField
                  v-model="form.flyerImage"
                  label="Flyer / Poster Resmi Event (Ditampilkan Utuh Tanpa Terpotong + Zoom Lightbox)"
                  placeholder="Upload PNG/JPG/WebP atau pilih preset di bawah"
                />
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <button
                    v-for="f in presetFlyers"
                    :key="f.value"
                    type="button"
                    class="rounded border hairline bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#068FED] hover:text-[#0374C4]"
                    @click="form.flyerImage = f.value"
                  >
                    {{ f.label }}
                  </button>
                </div>

                <div
                  v-if="form.flyerImage"
                  class="mt-4 overflow-hidden rounded-lg border hairline bg-white p-3 text-center"
                >
                  <img
                    :src="form.flyerImage"
                    alt="Preview Flyer Event"
                    class="mx-auto max-h-64 w-auto object-contain"
                  />
                  <p class="mt-2 font-mono text-[10px] text-slate-400">
                    Pratinjau uncropped (`object-contain`) — klik di halaman landing akan membuka zoom layar penuh.
                  </p>
                </div>
              </div>

              <div class="rounded-xl border hairline bg-white p-4">
                <AdminImageField
                  v-model="form.bannerImage"
                  label="Banner Alternatif (Opsional — dipakai pada kartu jika Flyer Utama kosong)"
                />
              </div>

              <div class="rounded-xl border hairline bg-white p-4">
                <label class="mb-1 block text-xs font-semibold text-slate-700">
                  URL Brosur / TOR / KAK Publik (Opsional)
                </label>
                <input
                  v-model="form.brochureUrl"
                  type="url"
                  placeholder="https://... (link PDF brosur publik yang boleh diunduh peserta)"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                />
                <p class="mt-1.5 text-[11px] text-slate-500">
                  Berbeda dengan Folder Drive Arsip Internal, link ini akan muncul sebagai tombol "Unduh Brosur / KAK" di halaman publik event.
                </p>
              </div>
            </div>

            <!-- TAB 3: RUNDOWN ACARA -->
            <div v-show="activeTab === 'rundown'" class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8DDFB] bg-[#F3FAFF] p-4">
                <div>
                  <p class="text-xs font-bold text-[#0B1829]">Susunan Acara / Rundown Timeline</p>
                  <p class="mt-0.5 text-[11px] text-slate-600">
                    Sesi dengan label <strong>Hari</strong> yang sama otomatis dikelompokkan rapi per hari di halaman landing event. Kosongkan jika rundown belum dirilis.
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-primary !py-1.5 !px-3.5 !text-xs"
                  @click="addRundownRow"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Tambah Sesi
                </button>
              </div>

              <div
                v-if="rundownList.length === 0"
                class="rounded-xl border border-dashed border-slate-300 bg-[#FAFBFD] p-8 text-center"
              >
                <ListOrdered class="mx-auto h-7 w-7 text-slate-300" />
                <p class="mt-2 text-xs font-medium text-slate-600">
                  Belum ada sesi rundown untuk event ini.
                </p>
                <button
                  type="button"
                  class="btn-secondary mt-3 !py-1.5 !px-3.5 !text-xs"
                  @click="addRundownRow"
                >
                  <Plus class="h-3.5 w-3.5" />
                  Tambah Sesi Pertama
                </button>
              </div>

              <div v-else class="space-y-3">
                <div
                  v-for="(item, idx) in rundownList"
                  :key="idx"
                  class="rounded-xl border hairline bg-[#FAFBFD] p-4"
                >
                  <div class="mb-3 flex items-center justify-between gap-2">
                    <span class="font-mono text-[11px] font-bold text-[#0374C4]">
                      Sesi #{{ idx + 1 }}
                    </span>
                    <div class="flex items-center gap-1">
                      <button
                        type="button"
                        class="rounded border hairline bg-white p-1 text-slate-500 hover:border-[#068FED] hover:text-[#0374C4] disabled:opacity-40"
                        :disabled="idx === 0"
                        title="Naikkan urutan"
                        @click="moveRundownRow(idx, -1)"
                      >
                        <ArrowUp class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded border hairline bg-white p-1 text-slate-500 hover:border-[#068FED] hover:text-[#0374C4] disabled:opacity-40"
                        :disabled="idx === rundownList.length - 1"
                        title="Turunkan urutan"
                        @click="moveRundownRow(idx, 1)"
                      >
                        <ArrowDown class="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        class="rounded border hairline bg-white p-1 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                        title="Hapus sesi"
                        @click="removeRundownRow(idx)"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-12">
                    <div class="sm:col-span-5">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Hari / Grup</label>
                      <input
                        v-model="item.day"
                        type="text"
                        placeholder="Hari 1 — Selasa, 22 Desember 2026"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-4">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Waktu (WIB) *</label>
                      <input
                        v-model="item.time"
                        type="text"
                        placeholder="08:30 – 10:00 WIB"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-3">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Kredit (Opsional)</label>
                      <input
                        v-model="item.credit"
                        type="text"
                        placeholder="2 JEP / 1 JPL"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-7">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Judul Materi / Agenda *</label>
                      <input
                        v-model="item.title"
                        type="text"
                        placeholder="Etik Penelitian Kesehatan & Prinsip Deklarasi Helsinki"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-5">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Narasumber / Moderator</label>
                      <input
                        v-model="item.speaker"
                        type="text"
                        placeholder="Dr. dr. ..."
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-12">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Deskripsi Sesi (Opsional)</label>
                      <input
                        v-model="item.description"
                        type="text"
                        placeholder="Ringkasan singkat materi / praktik yang dibahas..."
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- TAB 4: NARASUMBER & DETAIL LANDING PAGE -->
            <div v-show="activeTab === 'narasumber'" class="space-y-6">
              <!-- Speakers Repeater -->
              <div class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#B8DDFB] bg-[#F3FAFF] p-4">
                  <div>
                    <p class="text-xs font-bold text-[#0B1829]">Narasumber, Fasilitator &amp; Moderator</p>
                    <p class="mt-0.5 text-[11px] text-slate-600">
                      Hanya isi informasi publik profesional (Nama + Gelar, Peran, Institusi, Topik). Jangan cantumkan NIK/NIP atau nomor HP pribadi.
                    </p>
                  </div>
                  <button
                    type="button"
                    class="btn-primary !py-1.5 !px-3.5 !text-xs"
                    @click="addSpeakerRow"
                  >
                    <Plus class="h-3.5 w-3.5" />
                    Tambah Narasumber
                  </button>
                </div>

                <div
                  v-if="speakersList.length === 0"
                  class="rounded-xl border border-dashed border-slate-300 bg-[#FAFBFD] p-6 text-center text-xs text-slate-500"
                >
                  Belum ada narasumber ditambahkan. Klik "Tambah Narasumber" untuk menampilkan profil pembicara di halaman landing event.
                </div>

                <div
                  v-for="(sp, idx) in speakersList"
                  :key="idx"
                  class="rounded-xl border hairline bg-[#FAFBFD] p-4"
                >
                  <div class="mb-3 flex items-center justify-between">
                    <span class="font-mono text-[11px] font-bold text-[#0374C4]">Pembicara #{{ idx + 1 }}</span>
                    <button
                      type="button"
                      class="rounded border hairline bg-white p-1 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                      title="Hapus narasumber"
                      @click="removeSpeakerRow(idx)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-12">
                    <div class="sm:col-span-5">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Nama Lengkap &amp; Gelar *</label>
                      <input
                        v-model="sp.name"
                        type="text"
                        placeholder="Dr. dr. Ratna Dewi Puspita, M.Sc."
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-3">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Peran</label>
                      <input
                        v-model="sp.role"
                        type="text"
                        placeholder="Narasumber / Moderator / Keynote Speaker"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-4">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Institusi / Jabatan</label>
                      <input
                        v-model="sp.institution"
                        type="text"
                        placeholder="FK-KMK UGM / RS PKU Muhammadiyah Gamping"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-6">
                      <label class="mb-1 block text-[11px] font-semibold text-slate-600">Topik Materi (Opsional)</label>
                      <input
                        v-model="sp.topic"
                        type="text"
                        placeholder="Good Clinical Practice (GCP) & Audit Uji Klinik"
                        class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs focus:border-[#068FED] focus:outline-none"
                      />
                    </div>
                    <div class="sm:col-span-6">
                      <AdminImageField
                        v-model="sp.photo"
                        label="Foto Pembicara (Opsional — jika kosong tampil inisial)"
                        placeholder="/images/..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Structured Lists (1 item per line) -->
              <div class="grid gap-4 border-t hairline pt-5 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">
                    Tujuan Pembelajaran (1 poin per baris)
                  </label>
                  <textarea
                    v-model="objectivesText"
                    rows="5"
                    placeholder="Memahami prinsip etik penelitian kesehatan...&#10;Mampu menerapkan Good Clinical Practice (GCP)..."
                    class="w-full rounded-lg border hairline px-3 py-2 text-xs leading-relaxed focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">
                    Fasilitas &amp; Benefit Peserta (1 poin per baris)
                  </label>
                  <textarea
                    v-model="benefitsText"
                    rows="5"
                    placeholder="E-Sertifikat Resmi Kemenkes RI (LMS Plataran Sehat)&#10;Modul &amp; Materi Digital&#10;Workshop Kit &amp; Konsumsi"
                    class="w-full rounded-lg border hairline px-3 py-2 text-xs leading-relaxed focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">
                    Sasaran Profesi / Peserta (1 baris per profesi/kelompok)
                  </label>
                  <textarea
                    v-model="targetProfessionsText"
                    rows="4"
                    placeholder="Dokter &amp; Dokter Spesialis&#10;Perawat &amp; Bidan&#10;Apoteker &amp; Tenaga Farmasi"
                    class="w-full rounded-lg border hairline px-3 py-2 text-xs leading-relaxed focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">
                    Persyaratan &amp; Ketentuan LMS (1 poin per baris)
                  </label>
                  <textarea
                    v-model="requirementsText"
                    rows="4"
                    placeholder="Memiliki akun aktif SATUSEHAT SDMK / LMS Plataran Sehat&#10;Mengisi NIK 16 digit valid saat pendaftaran"
                    class="w-full rounded-lg border hairline px-3 py-2 text-xs leading-relaxed focus:border-[#068FED] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Sticky Bottom Save Bar -->
          <div class="flex items-center justify-between gap-3 border-t hairline bg-[#FAFBFD] px-6 py-3.5">
            <p class="hidden text-[11px] text-slate-500 sm:block">
              Data Flyer, Rundown &amp; Narasumber tetap aman dan tidak tertimpa saat Google Sheets sinkronisasi.
            </p>
            <div class="flex items-center gap-2.5">
              <button type="button" class="btn-secondary !py-2 !px-4" @click="emit('close')">Batal</button>
              <button type="submit" class="btn-primary !py-2 !px-5" :disabled="saving">
                {{ saving ? 'Menyimpan...' : props.event ? 'Simpan Perubahan' : 'Publikasikan Event' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

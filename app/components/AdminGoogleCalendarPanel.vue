<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Save,
  Upload,
} from 'lucide-vue-next'
import type { GoogleCalendarPublicConfig } from '#shared/types/eduverse'
import { TRAINING_CATEGORIES, buildGoogleCalendarSubscribeUrl } from '#shared/utils/calendar'

const props = defineProps<{
  config: GoogleCalendarPublicConfig | null
  feedUrl: string
}>()

const emit = defineEmits<{
  synced: []
}>()

const form = reactive({
  enabled: true,
  mode: 'ics-url' as 'ics-url' | 'api-key',
  calendarId: '',
  apiKey: '',
  icsUrl: '',
  defaultCategory: 'Training' as GoogleCalendarPublicConfig['defaultCategory'],
  autoSyncMinutes: 60,
})

const saving = ref(false)
const testing = ref(false)
const syncing = ref(false)
const importing = ref(false)
const copied = ref(false)
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const previewResult = ref<{ calendarName: string; foundCount: number; preview: any[] } | null>(null)
const manualIcsText = ref('')

watch(
  () => props.config,
  (cfg) => {
    if (!cfg) return
    form.enabled = cfg.enabled
    form.mode = cfg.mode
    form.calendarId = cfg.calendarId
    form.icsUrl = cfg.icsUrl
    form.defaultCategory = cfg.defaultCategory
    form.autoSyncMinutes = cfg.autoSyncMinutes
  },
  { immediate: true },
)

const liveFeedUrl = computed(() => {
  if (import.meta.client) {
    return `${window.location.origin}/api/calendar/events.ics`
  }
  return props.feedUrl
})

const subscribeGoogleUrl = computed(() => buildGoogleCalendarSubscribeUrl(liveFeedUrl.value))

async function copyUrl() {
  if (!import.meta.client) return
  await navigator.clipboard.writeText(liveFeedUrl.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 2000)
}

async function saveConfig() {
  saving.value = true
  feedback.value = null
  try {
    await $fetch('/api/admin/google-calendar', {
      method: 'PUT',
      body: {
        enabled: form.enabled,
        mode: form.mode,
        calendarId: form.calendarId,
        apiKey: form.apiKey || undefined,
        icsUrl: form.icsUrl,
        defaultCategory: form.defaultCategory,
        autoSyncMinutes: Number(form.autoSyncMinutes) || 60,
      },
    })
    form.apiKey = ''
    feedback.value = { type: 'success', text: 'Konfigurasi koneksi Google Calendar berhasil disimpan.' }
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan konfigurasi.' }
  } finally {
    saving.value = false
  }
}

async function testConnection() {
  testing.value = true
  feedback.value = null
  previewResult.value = null
  try {
    const res = await $fetch<any>('/api/admin/google-calendar/sync', {
      method: 'POST',
      body: {
        dryRun: true,
        mode: form.mode,
        calendarId: form.calendarId,
        apiKey: form.apiKey || undefined,
        icsUrl: form.icsUrl,
      },
    })
    previewResult.value = {
      calendarName: res.calendarName,
      foundCount: res.foundCount,
      preview: res.preview || [],
    }
    feedback.value = {
      type: 'success',
      text: `Koneksi berhasil! Ditemukan ${res.foundCount} event dari "${res.calendarName}". Klik "Sinkronisasi Sekarang" untuk menyimpan ke database.`,
    }
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Koneksi ke Google Calendar gagal.' }
  } finally {
    testing.value = false
  }
}

async function runSyncNow() {
  syncing.value = true
  feedback.value = null
  try {
    // Save settings first then sync
    await $fetch('/api/admin/google-calendar', {
      method: 'PUT',
      body: {
        enabled: true,
        mode: form.mode,
        calendarId: form.calendarId,
        apiKey: form.apiKey || undefined,
        icsUrl: form.icsUrl,
        defaultCategory: form.defaultCategory,
        autoSyncMinutes: Number(form.autoSyncMinutes) || 60,
      },
    })
    const res = await $fetch<any>('/api/admin/google-calendar/sync', {
      method: 'POST',
      body: { dryRun: false },
    })
    feedback.value = {
      type: 'success',
      text: `Sinkronisasi selesai (${res.calendarName}): ${res.added} event baru ditambahkan, ${res.updated} event diperbarui.`,
    }
    previewResult.value = null
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Sinkronisasi Google Calendar gagal.' }
  } finally {
    syncing.value = false
  }
}

function handleFileUpload(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    manualIcsText.value = String(reader.result || '')
  }
  reader.readAsText(file)
}

async function importIcs() {
  if (!manualIcsText.value.trim()) return
  importing.value = true
  feedback.value = null
  try {
    const res = await $fetch<any>('/api/admin/google-calendar/import-ics', {
      method: 'POST',
      body: {
        icsText: manualIcsText.value,
        defaultCategory: form.defaultCategory,
      },
    })
    feedback.value = {
      type: 'success',
      text: `Import .ics berhasil! ${res.added} event baru ditambahkan, ${res.updated} diperbarui.`,
    }
    manualIcsText.value = ''
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal mengimpor file .ics.' }
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Feedback Banner -->
    <div
      v-if="feedback"
      class="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
      :class="
        feedback.type === 'success'
          ? 'border-teal-200 bg-teal-50 text-teal-800'
          : 'border-red-200 bg-red-50 text-red-700'
      "
    >
      <CheckCircle2 v-if="feedback.type === 'success'" class="mt-0.5 h-4 w-4 shrink-0" />
      <AlertCircle v-else class="mt-0.5 h-4 w-4 shrink-0" />
      <span>{{ feedback.text }}</span>
    </div>

    <!-- SECTION A: Outbound Live Subscribe Feed (Eduverse -> Google Calendar) -->
    <div class="rounded-xl border hairline bg-white p-6">
      <div class="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
            Arah 1 · Eduverse → Google Calendar (Outbound Live Feed)
          </span>
          <h3 class="mt-1 text-lg font-bold text-[#0B1829]">
            Live iCalendar Feed (.ics) untuk Google Calendar
          </h3>
          <p class="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
            Semua event yang Anda tambah atau ubah di Admin ini otomatis tersedia sebagai feed RFC 5545.
            Tim Eduverse atau peserta cukup berlangganan URL di bawah pada Google Calendar agar jadwal selalu sinkron.
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a
            :href="subscribeGoogleUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-primary !py-2 !px-3.5 !text-xs"
          >
            <Calendar class="h-3.5 w-3.5" />
            Buka di Google Calendar
            <ExternalLink class="h-3 w-3" />
          </a>
          <a
            :href="liveFeedUrl"
            download="eduverse-health-training-calendar.ics"
            class="btn-secondary !py-2 !px-3.5 !text-xs"
          >
            <Download class="h-3.5 w-3.5" />
            Export .ics
          </a>
        </div>
      </div>

      <div class="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          :value="liveFeedUrl"
          readonly
          class="flex-1 rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2 font-mono text-xs text-slate-700"
        />
        <button type="button" class="btn-secondary !py-2 !px-4 !text-xs" @click="copyUrl">
          <Check v-if="copied" class="h-4 w-4 text-teal-600" />
          <Copy v-else class="h-4 w-4" />
          {{ copied ? 'URL Tersalin' : 'Salin URL Feed' }}
        </button>
      </div>
    </div>

    <!-- SECTION B: Inbound Sync (Google Calendar -> Eduverse) -->
    <div class="rounded-xl border hairline bg-white p-6">
      <div class="flex flex-wrap items-start justify-between gap-4 border-b hairline pb-4">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
            Arah 2 · Google Calendar → Eduverse (Inbound Live Sync)
          </span>
          <h3 class="mt-1 text-lg font-bold text-[#0B1829]">
            Tarik Jadwal dari Google Calendar Eduverse
          </h3>
          <p class="mt-1 text-xs text-slate-600">
            Hubungkan Google Calendar resmi Eduverse (tanpa API Key via Secret/Public iCal URL, atau menggunakan Google Calendar API v3).
          </p>
        </div>

        <div v-if="props.config" class="rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2 text-right text-xs">
          <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Status Sinkronisasi</p>
          <p
            class="mt-0.5 font-semibold"
            :class="
              props.config.lastSyncStatus === 'success'
                ? 'text-teal-700'
                : props.config.lastSyncStatus === 'error'
                  ? 'text-red-600'
                  : 'text-slate-600'
            "
          >
            {{ props.config.lastSyncMessage }}
          </p>
          <p v-if="props.config.lastSyncedAt" class="font-mono text-[10px] text-slate-400">
            Terakhir: {{ new Date(props.config.lastSyncedAt).toLocaleString('id-ID') }}
          </p>
        </div>
      </div>

      <!-- Mode Switch -->
      <div class="mt-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          class="rounded-xl border p-4 text-left transition-colors"
          :class="
            form.mode === 'ics-url'
              ? 'border-[#068FED] bg-[#F3FAFF]'
              : 'hairline bg-white hover:bg-slate-50'
          "
          @click="form.mode = 'ics-url'"
        >
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0374C4]">
            Rekomendasi · Tanpa API Key
          </p>
          <p class="mt-1 text-sm font-bold text-[#0B1829]">Google Calendar iCal URL (.ics)</p>
          <p class="mt-1 text-xs text-slate-500">
            Cukup salin "Secret address in iCal format" atau "Public address in iCal format" dari pengaturan Google Calendar.
          </p>
        </button>

        <button
          type="button"
          class="rounded-xl border p-4 text-left transition-colors"
          :class="
            form.mode === 'api-key'
              ? 'border-[#068FED] bg-[#F3FAFF]'
              : 'hairline bg-white hover:bg-slate-50'
          "
          @click="form.mode = 'api-key'"
        >
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Google Cloud Console
          </p>
          <p class="mt-1 text-sm font-bold text-[#0B1829]">Google Calendar API v3</p>
          <p class="mt-1 text-xs text-slate-500">
            Gunakan Calendar ID + Google Calendar API Key untuk penarikan metadata event langsung via API v3.
          </p>
        </button>
      </div>

      <!-- Config Fields -->
      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <div v-if="form.mode === 'ics-url'" class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Google Calendar iCal URL (.ics)
          </label>
          <input
            v-model="form.icsUrl"
            type="url"
            placeholder="https://calendar.google.com/calendar/ical/xxxxx/private-xxxx/basic.ics"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
          <p class="mt-1 text-[11px] text-slate-400">
            Atau isi Calendar ID publik di bawah ini jika kalender Google Anda berstatus Public.
          </p>
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Google Calendar ID {{ form.mode === 'api-key' ? '*' : '(Opsional jika iCal URL diisi)' }}
          </label>
          <input
            v-model="form.calendarId"
            type="text"
            placeholder="contoh: eduversehealth@gmail.com atau xxxx@group.calendar.google.com"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div v-if="form.mode === 'api-key'">
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Google Calendar API Key
            <span v-if="props.config?.hasApiKey" class="ml-1 font-mono text-[10px] text-teal-600">(Tersimpan)</span>
          </label>
          <input
            v-model="form.apiKey"
            type="password"
            :placeholder="props.config?.hasApiKey ? 'Kosongkan untuk mempertahankan key lama' : 'AIzaSy...'"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Kategori Default Event Impor</label>
          <select
            v-model="form.defaultCategory"
            class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
          >
            <option v-for="c in TRAINING_CATEGORIES" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Interval Rekomendasi Sync (Menit)</label>
          <input
            v-model.number="form.autoSyncMinutes"
            type="number"
            min="0"
            max="1440"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
          />
        </div>
      </div>

      <div class="mt-5 flex flex-wrap items-center gap-2.5 border-t hairline pt-4">
        <button type="button" class="btn-secondary !py-2 !px-4 !text-xs" :disabled="saving" @click="saveConfig">
          <Save class="h-3.5 w-3.5" />
          {{ saving ? 'Menyimpan...' : 'Simpan Konfigurasi' }}
        </button>
        <button type="button" class="btn-secondary !py-2 !px-4 !text-xs" :disabled="testing" @click="testConnection">
          <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': testing }" />
          {{ testing ? 'Menguji Koneksi...' : 'Test Koneksi & Preview' }}
        </button>
        <button type="button" class="btn-primary !py-2 !px-4 !text-xs" :disabled="syncing" @click="runSyncNow">
          <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': syncing }" />
          {{ syncing ? 'Menyinkronkan...' : 'Sinkronisasi Sekarang' }}
        </button>
      </div>

      <!-- Dry-run preview table -->
      <div v-if="previewResult" class="mt-5 rounded-lg border border-[#B8DDFB] bg-[#F5FAFF] p-4">
        <p class="text-xs font-bold text-[#0B1829]">
          Preview Event dari "{{ previewResult.calendarName }}" ({{ previewResult.foundCount }} event ditemukan):
        </p>
        <ul class="mt-2.5 divide-y divide-slate-200/80 text-xs">
          <li
            v-for="ev in previewResult.preview"
            :key="ev.googleEventId"
            class="flex items-center justify-between gap-4 py-1.5"
          >
            <span class="font-medium text-[#0B1829]">{{ ev.title }}</span>
            <span class="shrink-0 font-mono text-[11px] text-slate-500">
              {{ ev.startDate }} ({{ ev.category }})
            </span>
          </li>
        </ul>
      </div>
    </div>

    <!-- SECTION C: Direct .ics File Upload / Import -->
    <div class="rounded-xl border hairline bg-white p-6">
      <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        Import Manual File .ics
      </span>
      <h3 class="mt-1 text-base font-bold text-[#0B1829]">
        Upload / Impor File Ekspor Google Calendar (.ics)
      </h3>
      <p class="mt-1 text-xs text-slate-500">
        Punya file <code class="font-mono">.ics</code> hasil ekspor dari Google Calendar? Unggah di sini untuk langsung memasukkan seluruh jadwal pelatihan ke database.
      </p>

      <div class="mt-4 space-y-3">
        <input
          type="file"
          accept=".ics,text/calendar"
          class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-[#FAFBFD] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[#0B1829] hover:file:bg-slate-100"
          @change="handleFileUpload"
        />
        <textarea
          v-model="manualIcsText"
          rows="4"
          placeholder="Atau tempel konten file .ics (BEGIN:VCALENDAR ... END:VCALENDAR) di sini..."
          class="w-full rounded-lg border hairline bg-[#FAFBFD] p-3 font-mono text-xs focus:border-[#068FED] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          class="btn-primary !py-2 !px-4 !text-xs"
          :disabled="importing || !manualIcsText.trim()"
          @click="importIcs"
        >
          <Upload class="h-3.5 w-3.5" />
          {{ importing ? 'Mengimpor...' : 'Import Event dari .ics' }}
        </button>
      </div>
    </div>
  </div>
</template>

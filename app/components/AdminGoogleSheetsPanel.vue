<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  KeyRound,
  RefreshCw,
  Save,
  Upload,
} from 'lucide-vue-next'
import type { GoogleSheetsAdminConfig } from '#shared/types/eduverse'

const props = defineProps<{
  config: GoogleSheetsAdminConfig | null
  webhookUrl: string
  appsScriptCode: string
  stats?: {
    totalEvents: number
    sheetSyncedEvents: number
    completedEvents: number
    upcomingEvents: number
  }
}>()

const emit = defineEmits<{
  synced: []
}>()

const form = reactive({
  enabled: true,
  mode: 'apps-script' as 'apps-script' | 'csv-url' | 'api-key',
  spreadsheetId: '1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA',
  spreadsheetName: 'Rekap Kegiatan & Arsip Eduverse 2026-2027',
  spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA/edit?usp=drivesdk',
  sheetName: 'Rekap Detail Kegiatan',
  rootDriveFolderUrl: 'https://drive.google.com/drive/folders/1nJ8N1oYCCs5iDNCyEYYL7xaIYzZecIe7',
  appsScriptUrl: '',
  csvUrl: '',
  apiKey: '',
  syncStrategy: 'mirror-sheet' as 'mirror-sheet' | 'merge',
  autoSyncMinutes: 30,
})

const saving = ref(false)
const testing = ref(false)
const syncing = ref(false)
const importing = ref(false)
const replaceAllOnSync = ref(false)
const replaceAllOnCsv = ref(true)
const manualCsvText = ref('')
const copiedTarget = ref<'webhook' | 'secret' | 'script' | null>(null)
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const previewResult = ref<{
  sourceLabel: string
  foundCount: number
  completedCount: number
  upcomingCount: number
  preview: Array<{
    kodeRekap: string
    title: string
    startDate: string
    endDate: string
    category: string
    status: string
    partner: string
  }>
} | null>(null)

watch(
  () => props.config,
  (cfg) => {
    if (!cfg) return
    form.enabled = cfg.enabled
    form.mode = cfg.mode
    form.spreadsheetId = cfg.spreadsheetId
    form.spreadsheetName = cfg.spreadsheetName
    form.spreadsheetUrl = cfg.spreadsheetUrl
    form.sheetName = cfg.sheetName
    form.rootDriveFolderUrl = cfg.rootDriveFolderUrl
    form.appsScriptUrl = cfg.appsScriptUrl
    form.csvUrl = cfg.csvUrl
    form.syncStrategy = cfg.syncStrategy
    form.autoSyncMinutes = cfg.autoSyncMinutes
  },
  { immediate: true },
)

const liveWebhookUrl = computed(() => {
  if (import.meta.client) {
    return `${window.location.origin}/api/webhooks/google-sheets`
  }
  return props.webhookUrl
})

async function copyText(target: 'webhook' | 'secret' | 'script', text: string) {
  if (!import.meta.client || !text) return
  await navigator.clipboard.writeText(text)
  copiedTarget.value = target
  setTimeout(() => {
    if (copiedTarget.value === target) copiedTarget.value = null
  }, 2200)
}

async function saveConfig(regenerateSecret = false) {
  saving.value = true
  feedback.value = null
  try {
    await $fetch('/api/admin/google-sheets', {
      method: 'PUT',
      body: {
        enabled: form.enabled,
        mode: form.mode,
        spreadsheetId: form.spreadsheetId,
        spreadsheetName: form.spreadsheetName,
        spreadsheetUrl: form.spreadsheetUrl,
        sheetName: form.sheetName,
        rootDriveFolderUrl: form.rootDriveFolderUrl,
        appsScriptUrl: form.appsScriptUrl,
        csvUrl: form.csvUrl,
        apiKey: form.apiKey || undefined,
        syncStrategy: form.syncStrategy,
        autoSyncMinutes: Number(form.autoSyncMinutes) || 0,
        regenerateWebhookSecret: regenerateSecret,
      },
    })
    form.apiKey = ''
    feedback.value = {
      type: 'success',
      text: regenerateSecret
        ? 'Webhook secret baru berhasil dibuat. Jangan lupa perbarui SYNC_SECRET di Google Apps Script.'
        : 'Konfigurasi koneksi Google Sheets berhasil disimpan.',
    }
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan konfigurasi Google Sheets.' }
  } finally {
    saving.value = false
  }
}

async function testConnection() {
  testing.value = true
  feedback.value = null
  previewResult.value = null
  try {
    const res = await $fetch<any>('/api/admin/google-sheets/sync', {
      method: 'POST',
      body: {
        dryRun: true,
        mode: form.mode,
        spreadsheetId: form.spreadsheetId,
        sheetName: form.sheetName,
        appsScriptUrl: form.appsScriptUrl,
        csvUrl: form.csvUrl,
        apiKey: form.apiKey || undefined,
        syncStrategy: form.syncStrategy,
      },
    })
    previewResult.value = {
      sourceLabel: res.sourceLabel,
      foundCount: res.foundCount,
      completedCount: res.completedCount,
      upcomingCount: res.upcomingCount,
      preview: res.preview || [],
    }
    feedback.value = {
      type: 'success',
      text: `Koneksi berhasil! Terbaca ${res.foundCount} kegiatan (${res.completedCount} Selesai, ${res.upcomingCount} Terjadwal) dari "${res.sourceLabel}".`,
    }
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Koneksi ke Google Sheets gagal.' }
  } finally {
    testing.value = false
  }
}

async function runSyncNow() {
  syncing.value = true
  feedback.value = null
  try {
    await $fetch('/api/admin/google-sheets', {
      method: 'PUT',
      body: {
        enabled: true,
        mode: form.mode,
        spreadsheetId: form.spreadsheetId,
        spreadsheetName: form.spreadsheetName,
        spreadsheetUrl: form.spreadsheetUrl,
        sheetName: form.sheetName,
        rootDriveFolderUrl: form.rootDriveFolderUrl,
        appsScriptUrl: form.appsScriptUrl,
        csvUrl: form.csvUrl,
        apiKey: form.apiKey || undefined,
        syncStrategy: form.syncStrategy,
        autoSyncMinutes: Number(form.autoSyncMinutes) || 0,
      },
    })
    const res = await $fetch<any>('/api/admin/google-sheets/sync', {
      method: 'POST',
      body: {
        dryRun: false,
        replaceAll: replaceAllOnSync.value,
      },
    })
    feedback.value = {
      type: 'success',
      text: `Sinkronisasi selesai (${res.sourceLabel}): ${res.total} kegiatan — ${res.added} baru, ${res.updated} diperbarui, ${res.removed} dihapus.`,
    }
    previewResult.value = null
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Sinkronisasi Google Sheets gagal.' }
  } finally {
    syncing.value = false
  }
}

function handleCsvUpload(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    manualCsvText.value = String(reader.result || '')
  }
  reader.readAsText(file)
}

async function importCsvNow() {
  if (!manualCsvText.value.trim()) return
  importing.value = true
  feedback.value = null
  try {
    const res = await $fetch<any>('/api/admin/google-sheets/import-csv', {
      method: 'POST',
      body: {
        csvText: manualCsvText.value,
        replaceAll: replaceAllOnCsv.value,
        strategy: form.syncStrategy,
      },
    })
    feedback.value = {
      type: 'success',
      text: `Import CSV berhasil! ${res.total} kegiatan disinkronkan (${res.added} baru, ${res.updated} diperbarui, ${res.removed} dihapus).`,
    }
    manualCsvText.value = ''
    emit('synced')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal mengimpor file CSV.' }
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

    <!-- CONNECTED SPREADSHEET OVERVIEW CARD -->
    <div class="rounded-xl border hairline bg-white p-6">
      <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div class="space-y-1.5">
          <span class="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
            <FileSpreadsheet class="h-3.5 w-3.5" />
            Terhubung ke Google Spreadsheet Resmi Eduverse
          </span>
          <h3 class="text-lg font-bold text-[#0B1829]">
            {{ form.spreadsheetName }}
          </h3>
          <p class="font-mono text-xs text-slate-500">
            ID: {{ form.spreadsheetId }} · Tab: <strong class="text-[#0B1829]">{{ form.sheetName }}</strong>
          </p>
          <p v-if="props.config" class="text-xs text-slate-600">
            {{ props.config.lastSyncMessage }}
            <span v-if="props.config.lastSyncedAt" class="ml-1 font-mono text-[11px] text-slate-400">
              ({{ new Date(props.config.lastSyncedAt).toLocaleString('id-ID') }})
            </span>
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <a
            :href="form.spreadsheetUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-primary !py-2 !px-3.5 !text-xs"
          >
            <FileSpreadsheet class="h-3.5 w-3.5" />
            Buka Google Spreadsheet
            <ExternalLink class="h-3 w-3" />
          </a>
          <a
            v-if="form.rootDriveFolderUrl"
            :href="form.rootDriveFolderUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn-secondary !py-2 !px-3.5 !text-xs"
          >
            <FolderOpen class="h-3.5 w-3.5 text-[#068FED]" />
            Arsip Drive (67 PDF)
            <ExternalLink class="h-3 w-3" />
          </a>
        </div>
      </div>

      <div v-if="props.stats" class="mt-4 grid grid-cols-2 gap-3 border-t hairline pt-4 sm:grid-cols-4">
        <div class="rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2.5">
          <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Dari Sheet</p>
          <p class="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0B1829]">{{ props.stats.sheetSyncedEvents }}</p>
        </div>
        <div class="rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2.5">
          <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Sudah Terlaksana</p>
          <p class="mt-0.5 font-mono text-lg font-bold tabular-nums text-emerald-700">{{ props.stats.completedEvents }}</p>
        </div>
        <div class="rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2.5">
          <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Terjadwal (Mendatang)</p>
          <p class="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0374C4]">{{ props.stats.upcomingEvents }}</p>
        </div>
        <div class="rounded-lg border hairline bg-[#FAFBFD] px-3.5 py-2.5">
          <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Pipeline Google Cal</p>
          <p class="mt-0.5 font-mono text-xs font-semibold text-teal-700">Auto-export ke .ics</p>
        </div>
      </div>
    </div>

    <!-- SECTION A: LIVE PULL CONFIGURATION -->
    <div class="rounded-xl border hairline bg-white p-6">
      <div class="border-b hairline pb-4">
        <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
          Mode Sinkronisasi Live · Google Sheets → Kalender Website → Google Calendar
        </span>
        <h3 class="mt-1 text-base font-bold text-[#0B1829]">
          Konfigurasi Tarik Data Live dari Spreadsheet
        </h3>
        <p class="mt-1 text-xs text-slate-500">
          Karena spreadsheet arsip bersifat <strong>Privat</strong> (hanya akun <code>ahmadhaitsam763@gmail.com</code> &amp; <code>eduhealth.institute@gmail.com</code>), gunakan <strong>Google Apps Script Web App</strong> agar spreadsheet tetap aman privat tanpa perlu dibagikan ke publik.
        </p>
      </div>

      <!-- 3 Mode Cards -->
      <div class="mt-5 grid gap-3 md:grid-cols-3">
        <button
          type="button"
          class="rounded-xl border p-4 text-left transition-colors"
          :class="form.mode === 'apps-script' ? 'border-[#068FED] bg-[#F3FAFF]' : 'hairline bg-white hover:bg-slate-50'"
          @click="form.mode = 'apps-script'"
        >
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0374C4]">
            Rekomendasi · Sheet Privat
          </p>
          <p class="mt-1 text-sm font-bold text-[#0B1829]">Google Apps Script Bridge</p>
          <p class="mt-1 text-xs text-slate-500">
            Spreadsheet tetap 100% privat, mendukung PULL otomatis &amp; PUSH real-time langsung saat baris diedit.
          </p>
        </button>

        <button
          type="button"
          class="rounded-xl border p-4 text-left transition-colors"
          :class="form.mode === 'csv-url' ? 'border-[#068FED] bg-[#F3FAFF]' : 'hairline bg-white hover:bg-slate-50'"
          @click="form.mode = 'csv-url'"
        >
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Tanpa Kode · Publish Tab
          </p>
          <p class="mt-1 text-sm font-bold text-[#0B1829]">Published CSV URL</p>
          <p class="mt-1 text-xs text-slate-500">
            Publikasikan khusus tab <code>Rekap Detail Kegiatan</code> sebagai CSV (File → Share → Publish to web).
          </p>
        </button>

        <button
          type="button"
          class="rounded-xl border p-4 text-left transition-colors"
          :class="form.mode === 'api-key' ? 'border-[#068FED] bg-[#F3FAFF]' : 'hairline bg-white hover:bg-slate-50'"
          @click="form.mode = 'api-key'"
        >
          <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Google Cloud Console
          </p>
          <p class="mt-1 text-sm font-bold text-[#0B1829]">Google Sheets API v4</p>
          <p class="mt-1 text-xs text-slate-500">
            Tarik range <code>A1:AI500</code> langsung melalui Sheets API v4 menggunakan API Key.
          </p>
        </button>
      </div>

      <!-- Config Form Fields -->
      <div class="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Spreadsheet ID atau URL</label>
          <input
            v-model="form.spreadsheetId"
            type="text"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Tab Sheet</label>
          <input
            v-model="form.sheetName"
            type="text"
            class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div v-if="form.mode === 'apps-script'" class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Google Apps Script Web App URL (<code>https://script.google.com/macros/s/.../exec</code>)
          </label>
          <input
            v-model="form.appsScriptUrl"
            type="url"
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div v-if="form.mode === 'csv-url'" class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Published CSV URL (opsional jika link spreadsheet sudah dibuka viewer)
          </label>
          <input
            v-model="form.csvUrl"
            type="url"
            placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?gid=...&single=true&output=csv"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
          />
        </div>

        <div v-if="form.mode === 'api-key'" class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Google Sheets API Key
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
          <label class="mb-1 block text-xs font-semibold text-slate-700">Strategi Sinkronisasi</label>
          <select
            v-model="form.syncStrategy"
            class="w-full rounded-lg border hairline bg-white px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
          >
            <option value="mirror-sheet">Mirror Sheet (hapus baris yang dihapus di Sheet)</option>
            <option value="merge">Merge / Upsert (tambah &amp; perbarui tanpa menghapus)</option>
          </select>
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Auto-Sync Background (Menit, 0 = Manual)</label>
          <input
            v-model.number="form.autoSyncMinutes"
            type="number"
            min="0"
            max="1440"
            class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm focus:border-[#068FED] focus:outline-none"
          />
        </div>
      </div>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
        <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
          <input v-model="replaceAllOnSync" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
          Ganti seluruh jadwal kalender dengan isi Spreadsheet saat sinkronisasi
        </label>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn-secondary !py-2 !px-3.5 !text-xs" :disabled="saving" @click="saveConfig(false)">
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Menyimpan...' : 'Simpan Konfigurasi' }}
          </button>
          <button type="button" class="btn-secondary !py-2 !px-3.5 !text-xs" :disabled="testing" @click="testConnection">
            <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': testing }" />
            {{ testing ? 'Menguji...' : 'Test & Preview' }}
          </button>
          <button type="button" class="btn-primary !py-2 !px-4 !text-xs" :disabled="syncing" @click="runSyncNow">
            <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': syncing }" />
            {{ syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang' }}
          </button>
        </div>
      </div>

      <!-- Dry-run preview -->
      <div v-if="previewResult" class="mt-5 rounded-lg border border-[#B8DDFB] bg-[#F5FAFF] p-4">
        <p class="text-xs font-bold text-[#0B1829]">
          Preview dari "{{ previewResult.sourceLabel }}" — {{ previewResult.foundCount }} kegiatan
          ({{ previewResult.completedCount }} Selesai, {{ previewResult.upcomingCount }} Terjadwal):
        </p>
        <ul class="mt-2.5 divide-y divide-slate-200/80 text-xs">
          <li
            v-for="ev in previewResult.preview"
            :key="ev.kodeRekap"
            class="flex items-center justify-between gap-4 py-1.5"
          >
            <span class="font-medium text-[#0B1829]">
              <span class="mr-1.5 font-mono text-[10px] text-[#0374C4]">{{ ev.kodeRekap }}</span>
              {{ ev.title }}
            </span>
            <span class="shrink-0 font-mono text-[11px] text-slate-500">
              {{ ev.startDate }} · {{ ev.status }}
            </span>
          </li>
        </ul>
      </div>
    </div>

    <!-- SECTION B: REAL-TIME GOOGLE APPS SCRIPT BRIDGE (PRIVATE SHEET SAFE) -->
    <div class="rounded-xl border hairline bg-white p-6">
      <div class="flex flex-col justify-between gap-3 border-b hairline pb-4 sm:flex-row sm:items-start">
        <div>
          <span class="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
            <Code2 class="h-3.5 w-3.5" />
            Real-Time Bridge · Google Apps Script (Push Webhook &amp; Private Pull)
          </span>
          <h3 class="mt-1 text-base font-bold text-[#0B1829]">
            Skrip Koneksi Otomatis untuk Google Spreadsheet Privat Anda
          </h3>
          <p class="mt-1 text-xs text-slate-500">
            Tempel kode di bawah pada <strong>Extensions → Apps Script</strong> di Google Spreadsheet <em>Rekap Kegiatan &amp; Arsip Eduverse 2026-2027</em>. Anda bisa langsung klik menu <strong>Eduverse Calendar → Sinkronkan ke Website Sekarang</strong> dari Google Sheets, atau deploy sebagai Web App untuk auto-pull berkala.
          </p>
        </div>

        <button
          type="button"
          class="btn-primary !py-2 !px-3.5 !text-xs shrink-0"
          @click="copyText('script', props.appsScriptCode)"
        >
          <Check v-if="copiedTarget === 'script'" class="h-3.5 w-3.5" />
          <Copy v-else class="h-3.5 w-3.5" />
          {{ copiedTarget === 'script' ? 'Kode Tersalin!' : 'Salin Kode Apps Script' }}
        </button>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-[11px] font-semibold text-slate-600">Push Webhook Endpoint</label>
          <div class="flex gap-1.5">
            <input
              :value="liveWebhookUrl"
              readonly
              class="flex-1 rounded-lg border hairline bg-[#FAFBFD] px-3 py-1.5 font-mono text-xs text-slate-700"
            />
            <button
              type="button"
              class="btn-secondary !py-1.5 !px-2.5 !text-xs"
              @click="copyText('webhook', liveWebhookUrl)"
            >
              <Check v-if="copiedTarget === 'webhook'" class="h-3.5 w-3.5 text-teal-600" />
              <Copy v-else class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div>
          <label class="mb-1 block text-[11px] font-semibold text-slate-600">Sync Secret Token (Header x-eduverse-sync-secret)</label>
          <div class="flex gap-1.5">
            <input
              :value="props.config?.webhookSecret || ''"
              readonly
              class="flex-1 rounded-lg border hairline bg-[#FAFBFD] px-3 py-1.5 font-mono text-xs text-slate-700"
            />
            <button
              type="button"
              class="btn-secondary !py-1.5 !px-2.5 !text-xs"
              title="Salin secret"
              @click="copyText('secret', props.config?.webhookSecret || '')"
            >
              <Check v-if="copiedTarget === 'secret'" class="h-3.5 w-3.5 text-teal-600" />
              <Copy v-else class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="btn-secondary !py-1.5 !px-2.5 !text-xs"
              title="Buat secret baru"
              :disabled="saving"
              @click="saveConfig(true)"
            >
              <KeyRound class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <pre class="custom-scrollbar mt-4 max-h-64 overflow-auto rounded-lg border border-slate-800 bg-[#0B1829] p-4 font-mono text-[11px] leading-relaxed text-slate-200"><code>{{ props.appsScriptCode }}</code></pre>
    </div>

    <!-- SECTION C: INSTANT CSV UPLOAD IMPORT -->
    <div class="rounded-xl border hairline bg-white p-6">
      <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
        Import Manual Instan (File → Download → CSV di Google Sheets)
      </span>
      <h3 class="mt-1 text-base font-bold text-[#0B1829]">
        Upload / Impor CSV Tab "Rekap Detail Kegiatan"
      </h3>
      <p class="mt-1 text-xs text-slate-500">
        Alternatif tercepat tanpa deploy Apps Script: di Google Sheets buka tab <strong>Rekap Detail Kegiatan</strong>, klik <em>File → Download → Comma Separated Values (.csv)</em>, lalu unggah di sini.
      </p>

      <div class="mt-4 space-y-3">
        <input
          type="file"
          accept=".csv,text/csv"
          class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-[#FAFBFD] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[#0B1829] hover:file:bg-slate-100"
          @change="handleCsvUpload"
        />
        <textarea
          v-model="manualCsvText"
          rows="4"
          placeholder="Atau tempel konten CSV tab Rekap Detail Kegiatan di sini..."
          class="w-full rounded-lg border hairline bg-[#FAFBFD] p-3 font-mono text-xs focus:border-[#068FED] focus:bg-white focus:outline-none"
        />
        <div class="flex flex-wrap items-center justify-between gap-3">
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input v-model="replaceAllOnCsv" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
            Kosongkan jadwal lama &amp; ganti seluruhnya dengan isi CSV ini
          </label>
          <button
            type="button"
            class="btn-primary !py-2 !px-4 !text-xs"
            :disabled="importing || !manualCsvText.trim()"
            @click="importCsvNow"
          >
            <Upload class="h-3.5 w-3.5" />
            {{ importing ? 'Mengimpor...' : 'Import & Sinkronkan CSV' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

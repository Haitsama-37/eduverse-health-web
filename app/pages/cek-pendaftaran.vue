<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageCircle,
  Printer,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-vue-next'
import { buildGoogleCalendarTemplateUrl, formatDateRangeId, formatIdr } from '#shared/utils/calendar'
import {
  buildRegistrationWaMessage,
  getRegistrationStatusMeta,
  getTrackLabel,
} from '#shared/utils/registration'

useSeoMeta({
  title: 'Cek Status Pendaftaran & Upload Bukti Bayar — Eduverse Health',
  description:
    'Pantau status pendaftaran pelatihan, lihat Proforma Invoice, dan unggah bukti transfer Anda secara aman di Eduverse Health.',
})

const route = useRoute()
const config = useRuntimeConfig()
const { content, ready } = useSiteContent()
await ready

const bookingCode = ref(typeof route.query.code === 'string' ? route.query.code : '')
const verifier = ref(typeof route.query.v === 'string' ? route.query.v : '')

const loading = ref(false)
const uploading = ref(false)
const errorMsg = ref('')
const uploadFeedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const paymentNote = ref('')
const selectedFile = ref<File | null>(null)
const record = ref<any | null>(null)

const nowTick = ref(Date.now())
let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timer = setInterval(() => {
    nowTick.value = Date.now()
  }, 1000)
  if (bookingCode.value.trim() && verifier.value.trim()) {
    lookupStatus()
  }
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const countdownLabel = computed(() => {
  if (!record.value?.expiresAt || record.value.status !== 'pending_payment') return ''
  const diff = Date.parse(record.value.expiresAt) - nowTick.value
  if (diff <= 0) return 'Waktu habis (refresh untuk memperbarui status)'
  const hrs = Math.floor(diff / 3_600_000)
  const mins = Math.floor((diff % 3_600_000) / 60_000)
  const secs = Math.floor((diff % 60_000) / 1000)
  return `${String(hrs).padStart(2, '0')} jam ${String(mins).padStart(2, '0')} mnt ${String(secs).padStart(2, '0')} dtk`
})

const canUploadProof = computed(() => {
  if (!record.value) return false
  return ['pending_payment', 'pending_verification', 'pending_b2b_review', 'pending'].includes(record.value.status)
})

const waHref = computed(() => {
  if (!record.value) return '#'
  const waNum = (
    record.value.paymentInstructions?.whatsappNumber ||
    content.value.siteInfo.whatsappNumber ||
    config.public.whatsappNumber
  ).replace(/[^0-9]/g, '')
  const msg = buildRegistrationWaMessage(record.value, content.value.siteInfo.brandName)
  return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
})

const googleCalHref = computed(() => {
  if (!record.value?.eventMeta) return ''
  const em = record.value.eventMeta
  return buildGoogleCalendarTemplateUrl(
    {
      id: record.value.eventId || record.value.id,
      slug: em.slug || '',
      title: record.value.eventTitle,
      category: em.category,
      status: 'scheduled',
      participantType: record.value.participantType,
      format: em.format,
      startDate: em.startDate,
      endDate: em.endDate,
      startTime: em.startTime,
      endTime: em.endTime,
      timezone: 'Asia/Jakarta',
      location: em.location,
      partner: content.value.siteInfo.brandName,
      price: record.value.totalAmount || 0,
      quota: 0,
      registeredCount: 0,
      skpInfo: em.skpInfo,
      summary: `Kode Booking: ${record.value.bookingCode} | Email LMS: ${record.value.lmsEmail}`,
      description: `Pendaftaran ${record.value.eventTitle} — Kode Booking ${record.value.bookingCode}`,
      featured: false,
      published: true,
      source: 'manual',
      createdAt: record.value.createdAt,
      updatedAt: record.value.createdAt,
    },
    config.public.siteUrl,
  )
})

async function lookupStatus() {
  errorMsg.value = ''
  uploadFeedback.value = null
  loading.value = true
  try {
    const res = await $fetch<any>('/api/registrations/status', {
      method: 'POST',
      body: {
        bookingCode: bookingCode.value.trim(),
        verifier: verifier.value.trim(),
      },
    })
    record.value = res.registration
  } catch (err: any) {
    record.value = null
    errorMsg.value =
      err?.data?.statusMessage || 'Data pendaftaran tidak ditemukan. Periksa kembali kode booking & email/WA Anda.'
  } finally {
    loading.value = false
  }
}

function onFileSelected(ev: Event) {
  const input = ev.target as HTMLInputElement
  selectedFile.value = input.files?.[0] || null
}

async function uploadProof() {
  if (!record.value || !selectedFile.value) return
  uploading.value = true
  uploadFeedback.value = null
  try {
    const fd = new FormData()
    fd.append('bookingCode', record.value.bookingCode)
    fd.append('verifier', verifier.value.trim())
    fd.append('paymentNote', paymentNote.value.trim())
    fd.append('file', selectedFile.value)

    const res = await $fetch<any>('/api/registrations/upload-proof', {
      method: 'POST',
      body: fd,
    })
    record.value = res.registration
    selectedFile.value = null
    paymentNote.value = ''
    uploadFeedback.value = { type: 'success', text: res.message }
  } catch (err: any) {
    uploadFeedback.value = {
      type: 'error',
      text: err?.data?.statusMessage || 'Gagal mengunggah bukti transfer. Pastikan format JPG/PNG/WebP/PDF maks. 3 MB.',
    }
  } finally {
    uploading.value = false
  }
}

function printInvoice() {
  if (import.meta.client) window.print()
}
</script>

<template>
  <div class="bg-[#FAFBFD] py-12 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <!-- Page Header -->
      <div class="text-center print:hidden">
        <span class="eyebrow">Self-Service Portal</span>
        <h1 class="mt-2.5 text-3xl font-bold text-[#232323] sm:text-4xl">
          Cek Status Pendaftaran &amp; <span class="text-[#068FED]">Bukti Bayar</span>
        </h1>
        <p class="mx-auto mt-2.5 max-w-2xl text-sm text-[#54595F]">
          Masukkan Kode Booking dan Email (atau 4 digit terakhir nomor WhatsApp) untuk memantau verifikasi, mencetak Proforma Invoice, atau mengunggah bukti transfer secara aman.
        </p>
      </div>

      <!-- Lookup Form -->
      <form
        class="mt-8 rounded-xl border hairline bg-white p-5 shadow-xs sm:p-6 print:hidden"
        @submit.prevent="lookupStatus"
      >
        <div class="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div class="sm:col-span-5">
            <label class="mb-1 block text-xs font-semibold text-slate-700">Kode Booking *</label>
            <input
              v-model="bookingCode"
              type="text"
              required
              placeholder="Contoh: EDV-202612-A8F2"
              class="w-full rounded-lg border hairline px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#068FED] focus:outline-none"
            />
          </div>
          <div class="sm:col-span-5">
            <label class="mb-1 block text-xs font-semibold text-slate-700">Email atau 4 Digit Terakhir WA *</label>
            <input
              v-model="verifier"
              type="text"
              required
              placeholder="nama@email.com atau 4033"
              class="w-full rounded-lg border hairline px-3.5 py-2.5 text-sm focus:border-[#068FED] focus:outline-none"
            />
          </div>
          <div class="sm:col-span-2">
            <button type="submit" class="btn-primary w-full !py-2.5 !text-xs" :disabled="loading">
              <Search class="h-4 w-4" />
              {{ loading ? 'Mencari...' : 'Cek' }}
            </button>
          </div>
        </div>

        <p class="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck class="h-3.5 w-3.5 text-[#068FED]" />
          Dilindungi verifikasi 2-faktor (Kode Booking + Email/WA) sesuai prinsip keamanan UU PDP.
        </p>

        <div
          v-if="errorMsg"
          class="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>
      </form>

      <!-- RESULT: DIGITAL TICKET & PROFORMA INVOICE -->
      <div v-if="record" class="mt-8 space-y-6">
        <div class="overflow-hidden rounded-xl border hairline bg-white shadow-sm">
          <!-- Ticket Top Strip -->
          <div class="flex flex-col justify-between gap-4 border-b hairline bg-[#F5FAFF] px-6 py-5 sm:flex-row sm:items-center">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-xs font-bold tracking-wider text-[#0362A6]">
                  {{ record.bookingCode }}
                </span>
                <span
                  class="rounded-full px-2.5 py-0.5 font-heading text-[11px] font-bold"
                  :style="{
                    backgroundColor: getRegistrationStatusMeta(record.status).bg,
                    color: getRegistrationStatusMeta(record.status).text,
                  }"
                >
                  {{ getRegistrationStatusMeta(record.status).label }}
                </span>
              </div>
              <h2 class="mt-1.5 text-lg font-bold text-[#0B1829]">{{ record.eventTitle }}</h2>
              <p class="mt-0.5 text-xs text-slate-500">
                {{ getTrackLabel(record.track) }} · Didaftarkan {{ new Date(record.createdAt).toLocaleString('id-ID') }}
              </p>
            </div>

            <div class="flex flex-wrap gap-2 print:hidden">
              <button type="button" class="btn-secondary !py-2 !px-3.5 !text-xs" @click="printInvoice">
                <Printer class="h-3.5 w-3.5" />
                Cetak / PDF
              </button>
              <a
                v-if="googleCalHref"
                :href="googleCalHref"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary !py-2 !px-3.5 !text-xs"
              >
                <CalendarPlus class="h-3.5 w-3.5 text-[#068FED]" />
                Google Cal
              </a>
              <a
                :href="waHref"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-primary !bg-teal-600 !py-2 !px-3.5 !text-xs hover:!bg-teal-700"
              >
                <MessageCircle class="h-3.5 w-3.5" />
                WhatsApp Admin
              </a>
            </div>
          </div>

          <!-- Countdown / Rejection Alerts -->
          <div v-if="countdownLabel" class="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-6 py-3 text-xs text-amber-900">
            <span class="flex items-center gap-2 font-semibold">
              <Clock class="h-4 w-4 text-amber-600" />
              Sisa Waktu Seat Hold (Batas Pembayaran):
            </span>
            <span class="font-mono text-sm font-bold tabular-nums">{{ countdownLabel }}</span>
          </div>

          <div v-if="record.rejectionReason" class="flex items-start gap-2.5 border-b border-red-200 bg-red-50 px-6 py-3.5 text-xs text-red-800">
            <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p class="font-bold">Bukti Pembayaran Perlu Diperbaiki:</p>
              <p class="mt-0.5">{{ record.rejectionReason }}</p>
            </div>
          </div>

          <!-- Ticket & Proforma Details -->
          <div class="grid gap-6 p-6 md:grid-cols-2">
            <div class="space-y-3 text-xs">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Identitas Peserta &amp; SIAKPEL / LMS
              </p>
              <dl class="space-y-2">
                <div class="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt class="text-slate-500">Nama Sertifikat</dt>
                  <dd class="text-right font-semibold text-[#0B1829]">{{ record.certificateName }}</dd>
                </div>
                <div class="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt class="text-slate-500">NIK (Tersamarkan)</dt>
                  <dd class="font-mono font-semibold text-[#0B1829]">{{ record.nikMasked }}</dd>
                </div>
                <div class="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt class="text-slate-500">Email Plataran Sehat</dt>
                  <dd class="font-mono font-semibold text-[#0362A6]">{{ record.lmsEmail }}</dd>
                </div>
                <div class="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt class="text-slate-500">Profesi</dt>
                  <dd class="text-right font-semibold text-[#0B1829]">{{ record.profession }}</dd>
                </div>
                <div class="flex justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt class="text-slate-500">Institusi</dt>
                  <dd class="text-right font-semibold text-[#0B1829]">{{ record.institution }}</dd>
                </div>
                <div v-if="record.eventMeta" class="flex justify-between gap-2 pt-1">
                  <dt class="text-slate-500">Jadwal &amp; Lokasi</dt>
                  <dd class="text-right font-semibold text-[#0B1829]">
                    {{ formatDateRangeId(record.eventMeta.startDate, record.eventMeta.endDate) }} · {{ record.eventMeta.format }}
                  </dd>
                </div>
              </dl>
            </div>

            <div class="space-y-3 text-xs">
              <p class="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ringkasan Tagihan &amp; Rekening Resmi
              </p>
              <div class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-2">
                <div class="flex justify-between">
                  <span class="text-slate-500">Peserta ({{ record.participantType }})</span>
                  <span class="font-semibold text-[#0B1829]">{{ record.participantsCount }} orang</span>
                </div>
                <div v-if="record.discountAmount > 0" class="flex justify-between text-emerald-700">
                  <span>{{ record.discountLabel || 'Diskon' }}</span>
                  <span class="font-mono font-semibold">- {{ formatIdr(record.discountAmount) }}</span>
                </div>
                <div class="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#0B1829]">
                  <span>Total Investasi</span>
                  <span class="font-mono text-[#0374C4]">
                    {{ record.totalAmount > 0 ? formatIdr(record.totalAmount) : 'Gratis' }}
                  </span>
                </div>
                <div v-if="record.paymentScheme === 'dp_30' && record.payableNow > 0" class="flex justify-between text-xs font-semibold text-amber-800">
                  <span>Tagihan DP 30% Sekarang</span>
                  <span class="font-mono">{{ formatIdr(record.payableNow) }}</span>
                </div>
              </div>

              <div v-if="record.totalAmount > 0" class="rounded-lg border border-[#B8DDFB] bg-[#F5FAFF] p-3.5 space-y-1 text-[11px] text-slate-700">
                <p class="font-bold text-[#0362A6]">{{ record.paymentInstructions.legalEntity }}</p>
                <p>Bank: <strong>{{ record.paymentInstructions.bankName }}</strong></p>
                <p>No. Rekening: <strong class="font-mono">{{ record.paymentInstructions.bankAccountNumber }}</strong></p>
                <p>Atas Nama: <strong>{{ record.paymentInstructions.bankAccountHolder }}</strong></p>
                <p class="pt-1 text-[10px] text-slate-500">{{ record.paymentInstructions.taxNote }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- UPLOAD PAYMENT PROOF CARD (Hidden in print) -->
        <div v-if="canUploadProof" class="rounded-xl border hairline bg-white p-6 shadow-xs print:hidden">
          <div class="flex items-start justify-between gap-4">
            <div>
              <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">
                Konfirmasi Pembayaran
              </span>
              <h3 class="mt-1 text-base font-bold text-[#0B1829]">
                {{ record.hasPaymentProof ? 'Perbarui Bukti Transfer' : 'Unggah Bukti Transfer / PO Instansi' }}
              </h3>
              <p class="mt-1 text-xs text-slate-500">
                File disimpan di server privat (hanya dapat dilihat oleh tim Finance Eduverse Health). Format: JPG, PNG, WebP, atau PDF (maks. 3 MB).
              </p>
            </div>
            <span
              v-if="record.hasPaymentProof"
              class="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700"
            >
              <FileCheck2 class="h-3.5 w-3.5" />
              Bukti Sudah Diunggah
            </span>
          </div>

          <div
            v-if="uploadFeedback"
            class="mt-4 flex items-start gap-2 rounded-lg border px-4 py-3 text-xs font-medium"
            :class="
              uploadFeedback.type === 'success'
                ? 'border-teal-200 bg-teal-50 text-teal-800'
                : 'border-red-200 bg-red-50 text-red-700'
            "
          >
            <CheckCircle2 v-if="uploadFeedback.type === 'success'" class="mt-0.5 h-4 w-4 shrink-0" />
            <AlertCircle v-else class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ uploadFeedback.text }}</span>
          </div>

          <form class="mt-4 space-y-3.5" @submit.prevent="uploadProof">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              required
              class="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-200 file:bg-[#FAFBFD] file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-[#0B1829] hover:file:bg-slate-100"
              @change="onFileSelected"
            />
            <input
              v-model="paymentNote"
              type="text"
              placeholder="Catatan transfer (opsional, mis. Nama pengirim / Nomor PO / Tanggal transfer)..."
              class="w-full rounded-lg border hairline px-3.5 py-2 text-xs focus:border-[#068FED] focus:outline-none"
            />
            <button
              type="submit"
              class="btn-primary !py-2.5 !px-5 !text-xs"
              :disabled="uploading || !selectedFile"
            >
              <Upload class="h-3.5 w-3.5" />
              {{ uploading ? 'Mengunggah...' : 'Kirim Bukti Pembayaran' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

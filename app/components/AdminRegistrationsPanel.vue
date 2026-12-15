<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  MessageCircle,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-vue-next'
import type { EventRegistration, RegistrationStatus, TrainingEvent } from '#shared/types/eduverse'
import { formatIdr } from '#shared/utils/calendar'
import {
  buildRegistrationWaMessage,
  getRegistrationStatusMeta,
  getTrackLabel,
} from '#shared/utils/registration'

const props = defineProps<{
  registrations: EventRegistration[]
  events: TrainingEvent[]
  brandName?: string
}>()

const emit = defineEmits<{
  updated: []
}>()

const search = ref('')
const filterStatus = ref<string>('all')
const filterEventId = ref<string>('all')
const filterType = ref<string>('all')
const proofPreviewReg = ref<EventRegistration | null>(null)
const busyId = ref('')
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

const statusCounts = computed(() => {
  const list = props.registrations
  return {
    all: list.length,
    pending_verification: list.filter(r => r.status === 'pending_verification').length,
    pending_payment: list.filter(r => r.status === 'pending_payment' || r.status === 'pending').length,
    pending_b2b_review: list.filter(r => r.status === 'pending_b2b_review').length,
    confirmed: list.filter(r => r.status === 'confirmed').length,
    enrolled_lms: list.filter(r => r.status === 'enrolled_lms' || r.status === 'completed').length,
    waitlisted: list.filter(r => r.status === 'waitlisted').length,
  }
})

const filteredRegs = computed(() => {
  return props.registrations.filter((r) => {
    if (filterEventId.value !== 'all' && r.eventId !== filterEventId.value) return false
    if (filterType.value !== 'all' && r.participantType !== filterType.value) return false
    if (filterStatus.value !== 'all') {
      if (filterStatus.value === 'pending_payment' && r.status !== 'pending_payment' && r.status !== 'pending') {
        return false
      } else if (filterStatus.value !== 'pending_payment' && r.status !== filterStatus.value) {
        return false
      }
    }
    if (search.value.trim()) {
      const q = search.value.trim().toLowerCase()
      const hay = `${r.bookingCode || r.id} ${r.fullName} ${r.certificateName || ''} ${r.email} ${r.lmsEmail || ''} ${r.nik || ''} ${r.phone} ${r.institution} ${r.eventTitle}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const lmsExportHref = computed(() => {
  const params = new URLSearchParams()
  if (filterEventId.value !== 'all') params.set('eventId', filterEventId.value)
  const qs = params.toString()
  return qs ? `/api/admin/registrations/export-lms?${qs}` : '/api/admin/registrations/export-lms'
})

async function runAction(
  reg: EventRegistration,
  payload: { status?: RegistrationStatus; action?: string; rejectionReason?: string },
  successText: string,
) {
  busyId.value = reg.id
  feedback.value = null
  try {
    await $fetch(`/api/admin/registrations/${reg.id}`, {
      method: 'PATCH',
      body: payload,
    })
    feedback.value = { type: 'success', text: successText }
    if (proofPreviewReg.value?.id === reg.id) proofPreviewReg.value = null
    emit('updated')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal memperbarui status pendaftaran.' }
  } finally {
    busyId.value = ''
  }
}

async function rejectProof(reg: EventRegistration) {
  if (!import.meta.client) return
  const reason = window.prompt(
    `Alasan penolakan bukti bayar ${reg.bookingCode || reg.id} (akan tampil ke peserta):`,
    'Nominal transfer belum sesuai atau foto bukti belum terbaca jelas. Mohon unggah ulang.',
  )
  if (reason === null) return
  await runAction(
    reg,
    { action: 'reject-proof', rejectionReason: reason },
    `Bukti bayar ${reg.bookingCode || reg.id} ditolak & peserta diberi perpanjangan 12 jam untuk unggah ulang.`,
  )
}

async function deleteReg(reg: EventRegistration) {
  if (import.meta.client && !window.confirm(`Hapus permanen data pendaftar ${reg.fullName} (${reg.bookingCode || reg.id})?`)) {
    return
  }
  busyId.value = reg.id
  try {
    await $fetch(`/api/admin/registrations/${reg.id}`, { method: 'DELETE' })
    feedback.value = { type: 'success', text: `Pendaftar ${reg.fullName} dihapus & kuota diperbarui.` }
    emit('updated')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menghapus data pendaftaran.' }
  } finally {
    busyId.value = ''
  }
}

function waHrefFor(reg: EventRegistration) {
  const num = reg.phone.replace(/^0/, '62').replace(/[^0-9]/g, '')
  const msg = buildRegistrationWaMessage(reg, props.brandName || 'Eduverse Health')
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
}

function exportFullCsv() {
  if (!import.meta.client || filteredRegs.value.length === 0) return
  const headers = [
    'Kode Booking',
    'Tanggal Daftar',
    'Jalur',
    'Status',
    'Kegiatan / Program',
    'Nama KTP',
    'Nama Sertifikat',
    'NIK',
    'Email Aktif',
    'Email LMS Plataran Sehat',
    'WhatsApp',
    'Profesi',
    'Institusi',
    'Kota',
    'Tipe',
    'Jumlah Peserta',
    'Total Tagihan',
    'Dibayar Awal',
    'Skema',
    'Bukti Bayar',
    'Badan Hukum B2B',
    'NPWP',
    'Catatan',
  ]
  const rows = filteredRegs.value.map(r => [
    r.bookingCode || r.id,
    r.createdAt,
    r.track || '',
    r.status,
    r.eventTitle,
    r.fullName,
    r.certificateName || r.fullName,
    r.nik ? `'${r.nik}` : '-',
    r.email,
    r.lmsEmail || r.email,
    r.phone,
    r.profession,
    r.institution,
    r.city || '-',
    r.participantType,
    String(r.participantsCount),
    String(r.totalAmount || 0),
    String(r.payableNow || 0),
    r.paymentScheme || '',
    r.paymentProofFile ? 'ADA' : '-',
    r.companyLegalName || '-',
    r.companyNpwp || '-',
    r.notes || '',
  ])
  const csv = '\uFEFF' + [headers, ...rows]
    .map(cols => cols.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `eduverse-registrations-full-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="space-y-4">
    <!-- Feedback -->
    <div
      v-if="feedback"
      class="flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-medium"
      :class="feedback.type === 'success' ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-red-200 bg-red-50 text-red-700'"
    >
      <span>{{ feedback.text }}</span>
      <button type="button" class="text-slate-400 hover:text-slate-700" @click="feedback = null">
        <X class="h-4 w-4" />
      </button>
    </div>

    <!-- Header & LMS Multi-Enroll Export Bar -->
    <div class="flex flex-col justify-between gap-3 rounded-xl border hairline bg-white p-4 lg:flex-row lg:items-center">
      <div>
        <h3 class="text-sm font-bold text-[#0B1829]">
          Manajemen Pendaftar, Verifikasi Bukti Bayar &amp; Enroll LMS Plataran Sehat
        </h3>
        <p class="mt-0.5 text-xs text-slate-500">
          Otomatis melepaskan kursi <em>pending_payment</em> yang kedaluwarsa (&gt;24 jam) dan memisahkan peserta siap <em>Multi-Enroll</em> ke Admin LMS Kemenkes.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <a
          :href="lmsExportHref"
          class="btn-primary !bg-teal-600 !py-2 !px-3.5 !text-xs hover:!bg-teal-700"
          title="Export hanya peserta Terkonfirmasi / Enrolled dengan Email LMS bersih siap upload ke Admin LMS Plataran Sehat"
        >
          <FileSpreadsheet class="h-3.5 w-3.5" />
          Export Multi-Enroll LMS (.csv)
        </a>
        <button
          type="button"
          class="btn-secondary !py-2 !px-3.5 !text-xs"
          :disabled="filteredRegs.length === 0"
          @click="exportFullCsv"
        >
          <Download class="h-3.5 w-3.5" />
          Export Semua ({{ filteredRegs.length }})
        </button>
      </div>
    </div>

    <!-- Status Quick Filter Chips -->
    <div class="flex flex-wrap items-center gap-1.5">
      <button
        v-for="chip in [
          { key: 'all', label: 'Semua', count: statusCounts.all },
          { key: 'pending_verification', label: 'Perlu Verifikasi Bukti', count: statusCounts.pending_verification },
          { key: 'pending_payment', label: 'Menunggu Bayar', count: statusCounts.pending_payment },
          { key: 'pending_b2b_review', label: 'Review B2B / In-House', count: statusCounts.pending_b2b_review },
          { key: 'confirmed', label: 'Terkonfirmasi (Siap LMS)', count: statusCounts.confirmed },
          { key: 'enrolled_lms', label: 'Enrolled LMS', count: statusCounts.enrolled_lms },
          { key: 'waitlisted', label: 'Waitlist', count: statusCounts.waitlisted },
        ]"
        :key="chip.key"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
        :class="
          filterStatus === chip.key
            ? 'border-[#0B1829] bg-[#0B1829] text-white'
            : 'hairline bg-white text-slate-600 hover:border-[#068FED]/50'
        "
        @click="filterStatus = chip.key"
      >
        {{ chip.label }}
        <span
          class="rounded px-1.5 py-0.5 font-mono text-[10px]"
          :class="filterStatus === chip.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'"
        >
          {{ chip.count }}
        </span>
      </button>
    </div>

    <!-- Search & Dropdown Filters -->
    <div class="flex flex-col gap-3 rounded-xl border hairline bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="relative flex-1 sm:max-w-sm">
        <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          v-model="search"
          type="search"
          placeholder="Cari kode booking, nama, NIK, email LMS..."
          class="w-full rounded-lg border hairline bg-[#FAFBFD] py-2 pl-9 pr-3 text-xs focus:border-[#068FED] focus:bg-white focus:outline-none"
        />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <select
          v-model="filterEventId"
          class="max-w-xs rounded-lg border hairline bg-[#FAFBFD] px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">Semua Kegiatan / Program</option>
          <option v-for="ev in events" :key="ev.id" :value="ev.id">
            {{ ev.kodeRekap ? `[${ev.kodeRekap}] ` : '' }}{{ ev.title.slice(0, 52) }}
          </option>
        </select>

        <select
          v-model="filterType"
          class="rounded-lg border hairline bg-[#FAFBFD] px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">Individual &amp; Corporate</option>
          <option value="Individual">Individual</option>
          <option value="Corporate">Corporate / BUMN</option>
        </select>
      </div>
    </div>

    <!-- Table -->
    <div class="overflow-hidden rounded-xl border hairline bg-white">
      <div class="custom-scrollbar overflow-x-auto">
        <table class="w-full min-w-[1040px] border-collapse text-left text-xs">
          <thead>
            <tr class="border-b hairline bg-[#FAFBFD] font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <th class="px-4 py-3">Kode &amp; Peserta (SIAKPEL/LMS)</th>
              <th class="px-4 py-3">Kegiatan &amp; Jalur</th>
              <th class="px-4 py-3">Tagihan &amp; Bukti</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-900/6">
            <tr v-if="filteredRegs.length === 0">
              <td colspan="5" class="px-6 py-10 text-center text-sm text-slate-500">
                Tidak ada data pendaftar yang cocok dengan filter saat ini.
              </td>
            </tr>
            <tr v-for="reg in filteredRegs" :key="reg.id" class="hover:bg-[#FAFBFD]">
              <td class="px-4 py-3.5 align-top">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0362A6]">
                    {{ reg.bookingCode || reg.id }}
                  </span>
                  <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                    {{ reg.participantType }} ({{ reg.participantsCount }} org)
                  </span>
                </div>
                <p class="mt-1 font-bold text-[#0B1829]">{{ reg.certificateName || reg.fullName }}</p>
                <p class="mt-0.5 font-mono text-[11px] text-[#0374C4]">LMS: {{ reg.lmsEmail || reg.email }}</p>
                <p class="mt-0.5 text-[11px] text-slate-500">
                  {{ reg.profession }} · {{ reg.institution }}
                  <span v-if="reg.nik" class="font-mono text-[10px] text-slate-400"> · NIK {{ reg.nik }}</span>
                </p>
              </td>

              <td class="max-w-xs px-4 py-3.5 align-top">
                <p class="font-semibold leading-snug text-[#0B1829]">{{ reg.eventTitle }}</p>
                <p class="mt-0.5 text-[11px] text-slate-500">{{ getTrackLabel(reg.track) }}</p>
                <p class="mt-0.5 font-mono text-[10px] text-slate-400">
                  {{ new Date(reg.createdAt).toLocaleString('id-ID') }}
                </p>
                <p v-if="reg.companyLegalName" class="mt-1 rounded bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-800">
                  B2B: {{ reg.companyLegalName }} {{ reg.companyNpwp ? `(NPWP: ${reg.companyNpwp})` : '' }}
                </p>
              </td>

              <td class="whitespace-nowrap px-4 py-3.5 align-top">
                <p class="font-mono font-bold tabular-nums text-[#0B1829]">
                  {{ (reg.totalAmount || 0) > 0 ? formatIdr(reg.totalAmount) : 'Gratis' }}
                </p>
                <p v-if="reg.paymentScheme === 'dp_30' && reg.payableNow > 0" class="font-mono text-[10px] text-amber-700">
                  DP 30%: {{ formatIdr(reg.payableNow) }}
                </p>
                <button
                  v-if="reg.paymentProofFile"
                  type="button"
                  class="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#B8DDFB] bg-[#F5FAFF] px-2 py-1 text-[10px] font-semibold text-[#0362A6] hover:bg-[#EEF7FE]"
                  @click="proofPreviewReg = reg"
                >
                  <Eye class="h-3 w-3" />
                  Lihat Bukti Transfer
                </button>
                <p v-else-if="(reg.totalAmount || 0) > 0" class="mt-1 text-[10px] text-slate-400">
                  Belum unggah bukti
                </p>
              </td>

              <td class="whitespace-nowrap px-4 py-3.5 align-top">
                <span
                  class="inline-block rounded-full px-2.5 py-0.5 font-heading text-[10px] font-bold"
                  :style="{
                    backgroundColor: getRegistrationStatusMeta(reg.status).bg,
                    color: getRegistrationStatusMeta(reg.status).text,
                  }"
                >
                  {{ getRegistrationStatusMeta(reg.status).short }}
                </span>
                <div class="mt-1.5">
                  <select
                    :value="reg.status"
                    :disabled="busyId === reg.id"
                    class="rounded-md border hairline bg-white px-2 py-1 font-mono text-[10px] text-slate-600"
                    @change="
                      runAction(
                        reg,
                        { status: ($event.target as HTMLSelectElement).value as RegistrationStatus },
                        `Status ${reg.bookingCode || reg.id} diperbarui.`
                      )
                    "
                  >
                    <option value="pending_payment">pending_payment</option>
                    <option value="pending_verification">pending_verification</option>
                    <option value="pending_b2b_review">pending_b2b_review</option>
                    <option value="confirmed">confirmed</option>
                    <option value="enrolled_lms">enrolled_lms</option>
                    <option value="completed">completed</option>
                    <option value="waitlisted">waitlisted</option>
                    <option value="expired">expired</option>
                    <option value="refund_requested">refund_requested</option>
                    <option value="refunded">refunded</option>
                    <option value="credit_voucher">credit_voucher</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </div>
              </td>

              <td class="whitespace-nowrap px-4 py-3.5 align-top text-right">
                <div class="inline-flex flex-wrap items-center justify-end gap-1">
                  <!-- Verify Paid -->
                  <button
                    v-if="['pending_verification', 'pending_payment', 'pending_b2b_review', 'pending'].includes(reg.status)"
                    type="button"
                    class="rounded-md border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                    title="Verifikasi Lunas / Konfirmasi Kursi"
                    :disabled="busyId === reg.id"
                    @click="runAction(reg, { action: 'verify-paid' }, `${reg.bookingCode || reg.id} berhasil diverifikasi LUNAS / CONFIRMED.`)"
                  >
                    <CheckCircle2 class="h-3.5 w-3.5" />
                  </button>

                  <!-- Reject Proof -->
                  <button
                    v-if="reg.status === 'pending_verification'"
                    type="button"
                    class="rounded-md border border-amber-200 bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100"
                    title="Tolak Bukti Transfer (minta unggah ulang)"
                    :disabled="busyId === reg.id"
                    @click="rejectProof(reg)"
                  >
                    <XCircle class="h-3.5 w-3.5" />
                  </button>

                  <!-- Mark Enrolled LMS -->
                  <button
                    v-if="reg.status === 'confirmed'"
                    type="button"
                    class="rounded-md border border-teal-200 bg-teal-50 p-1.5 text-teal-700 hover:bg-teal-100"
                    title="Tandai Sudah Di-enroll di LMS Plataran Sehat"
                    :disabled="busyId === reg.id"
                    @click="runAction(reg, { action: 'mark-enrolled-lms' }, `${reg.bookingCode || reg.id} ditandai Enrolled LMS Plataran Sehat.`)"
                  >
                    <GraduationCap class="h-3.5 w-3.5" />
                  </button>

                  <!-- Promote from Waitlist -->
                  <button
                    v-if="reg.status === 'waitlisted'"
                    type="button"
                    class="rounded-md border border-[#B8DDFB] bg-[#EEF7FE] p-1.5 text-[#0362A6] hover:bg-[#DCF0FE]"
                    title="Promosikan dari Waitlist ke Kursi Aktif"
                    :disabled="busyId === reg.id"
                    @click="runAction(reg, { action: 'promote-waitlist' }, `${reg.bookingCode || reg.id} berhasil dipromosikan dari Waitlist.`)"
                  >
                    <ArrowUpCircle class="h-3.5 w-3.5" />
                  </button>

                  <!-- Smart WhatsApp -->
                  <a
                    :href="waHrefFor(reg)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="rounded-md border hairline p-1.5 text-teal-600 hover:border-teal-300 hover:bg-teal-50"
                    title="Kirim WhatsApp sesuai status"
                  >
                    <MessageCircle class="h-3.5 w-3.5" />
                  </a>

                  <!-- Delete -->
                  <button
                    type="button"
                    class="rounded-md border hairline p-1.5 text-slate-400 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                    title="Hapus Pendaftar"
                    :disabled="busyId === reg.id"
                    @click="deleteReg(reg)"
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

    <!-- PRIVATE PAYMENT PROOF PREVIEW MODAL (Admin-Authenticated Only!) -->
    <Teleport to="body">
      <div
        v-if="proofPreviewReg && proofPreviewReg.paymentProofFile"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        @click.self="proofPreviewReg = null"
      >
        <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border hairline bg-white shadow-2xl">
          <div class="flex items-center justify-between border-b hairline px-5 py-3.5">
            <div>
              <p class="font-mono text-[10px] font-bold uppercase text-[#0374C4]">
                Bukti Pembayaran Privat · {{ proofPreviewReg.bookingCode || proofPreviewReg.id }}
              </p>
              <h4 class="text-sm font-bold text-[#0B1829]">
                {{ proofPreviewReg.certificateName || proofPreviewReg.fullName }} —
                {{ formatIdr(proofPreviewReg.payableNow || proofPreviewReg.totalAmount || 0) }}
              </h4>
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              @click="proofPreviewReg = null"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <div class="p-5 space-y-4">
            <p v-if="proofPreviewReg.paymentNote" class="rounded-lg bg-[#FAFBFD] p-3 text-xs text-slate-600">
              <strong>Catatan Pengirim:</strong> {{ proofPreviewReg.paymentNote }}
            </p>

            <div class="overflow-hidden rounded-lg border hairline bg-slate-50">
              <iframe
                v-if="proofPreviewReg.paymentProofFile.endsWith('.pdf')"
                :src="`/api/admin/proofs/${encodeURIComponent(proofPreviewReg.paymentProofFile)}`"
                class="h-[460px] w-full"
              />
              <img
                v-else
                :src="`/api/admin/proofs/${encodeURIComponent(proofPreviewReg.paymentProofFile)}`"
                alt="Bukti Transfer"
                class="mx-auto max-h-[480px] w-auto object-contain"
              />
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 border-t hairline pt-4">
              <a
                :href="`/api/admin/proofs/${encodeURIComponent(proofPreviewReg.paymentProofFile)}`"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary !py-2 !px-3.5 !text-xs"
              >
                <ExternalLink class="h-3.5 w-3.5" />
                Buka Tab Baru
              </a>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="btn-secondary !border-amber-200 !bg-amber-50 !py-2 !px-3.5 !text-xs !text-amber-800 hover:!bg-amber-100"
                  @click="rejectProof(proofPreviewReg)"
                >
                  <XCircle class="h-3.5 w-3.5" />
                  Tolak Bukti
                </button>
                <button
                  type="button"
                  class="btn-primary !bg-emerald-600 !py-2 !px-4 !text-xs hover:!bg-emerald-700"
                  @click="
                    runAction(
                      proofPreviewReg,
                      { action: 'verify-paid' },
                      `${proofPreviewReg.bookingCode || proofPreviewReg.id} diverifikasi LUNAS / CONFIRMED.`
                    )
                  "
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  Verifikasi Lunas
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

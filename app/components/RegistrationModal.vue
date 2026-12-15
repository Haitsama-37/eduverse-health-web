<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  MessageCircle,
  ShieldCheck,
  Tag,
  Users,
  X,
} from 'lucide-vue-next'
import { buildGoogleCalendarTemplateUrl, formatIdr } from '#shared/utils/calendar'
import {
  SIAKPEL_PROFESSIONS,
  buildRegistrationWaMessage,
  calculateRegistrationPricing,
  checkProfessionSkpAdvisory,
  getRegistrationStatusMeta,
  getTrackLabel,
  isNonSkpProfession,
} from '#shared/utils/registration'
import type { BillingTerm, PaymentScheme } from '#shared/types/eduverse'

const { isOpen, target, close } = useRegistrationModal()
const { clearCart } = useCart()
const { content } = useSiteContent()
const config = useRuntimeConfig()

const step = ref<1 | 2 | 3>(1)
const sameAsMainEmail = ref(true)
const certNameTouched = ref(false)
const copiedCode = ref(false)

const form = reactive({
  participantType: 'Individual' as 'Individual' | 'Corporate',
  participantsCount: 1,
  paymentScheme: 'full' as PaymentScheme,
  billingTerm: 'po_invoice' as BillingTerm,
  voucherCode: '',
  fullName: '',
  certificateName: '',
  nik: '',
  email: '',
  lmsEmail: '',
  phone: '',
  institution: '',
  city: '',
  profession: 'Perawat / Ners',
  requiresSkp: true,
  companyLegalName: '',
  companyNpwp: '',
  financePicName: '',
  financePicEmail: '',
  agreeDataAccuracy: false,
  agreeTermsAndPrivacy: false,
  website: '', // honeypot
  notes: '',
})

const submitting = ref(false)
const errorMsg = ref('')
const submittedReg = ref<any | null>(null)

const effectiveUnitPrice = computed(() => {
  if (!target.value) return 0
  if (typeof target.value.price === 'number') return target.value.price
  if (target.value.eventObj) return target.value.eventObj.price || 0
  return 0
})

const isCompletedEvent = computed(() => {
  const st = target.value?.eventObj?.status
  return st === 'completed' || st === 'cancelled'
})

const remainingSeats = computed<number | null>(() => {
  const ev = target.value?.eventObj
  if (!ev || isCompletedEvent.value) return null
  if (typeof ev.remainingSeats === 'number') return ev.remainingSeats
  return Math.max(0, (ev.quota || 0) - (ev.registeredCount || 0))
})

const isWaitlistMode = computed(() => {
  if (isCompletedEvent.value || form.participantType === 'Corporate') return false
  if (remainingSeats.value === null) return false
  return remainingSeats.value < (Number(form.participantsCount) || 1)
})

const pricing = computed(() => {
  const scheme: PaymentScheme =
    effectiveUnitPrice.value <= 0
      ? 'free'
      : form.participantType === 'Corporate'
        ? form.billingTerm === 'po_invoice'
          ? 'corporate_po'
          : form.billingTerm === 'dp_50'
            ? 'dp_30'
            : 'full'
        : form.paymentScheme

  return calculateRegistrationPricing({
    unitPrice: effectiveUnitPrice.value,
    participantsCount: Number(form.participantsCount) || 1,
    paymentScheme: scheme,
    voucherCode: form.voucherCode,
  })
})

const nonSkpSelected = computed(() => isNonSkpProfession(form.profession) || !form.requiresSkp)

const skpAdvisory = computed(() =>
  checkProfessionSkpAdvisory(form.profession, target.value?.category, target.value?.eventTitle),
)

const nikDigitsCount = computed(() => form.nik.replace(/\D/g, '').length)

const needNikNow = computed(() => form.participantType === 'Individual' && !nonSkpSelected.value)

watch(isOpen, (val) => {
  if (!val) return
  step.value = 1
  errorMsg.value = ''
  submittedReg.value = null
  copiedCode.value = false
  sameAsMainEmail.value = true
  certNameTouched.value = false
  form.notes = target.value?.defaultNotes || ''
  form.participantsCount = target.value?.participantsCount || 1
  form.participantType =
    target.value?.category === 'Corporate / B2B' || isCompletedEvent.value ? 'Corporate' : 'Individual'
  form.paymentScheme = effectiveUnitPrice.value > 0 ? 'full' : 'free'
  form.agreeDataAccuracy = false
  form.agreeTermsAndPrivacy = false
  form.website = ''
})

watch(
  () => form.fullName,
  (val) => {
    if (!certNameTouched.value) {
      form.certificateName = val
    }
  },
)

watch(
  () => [form.email, sameAsMainEmail.value] as const,
  ([emailVal, same]) => {
    if (same) form.lmsEmail = emailVal
  },
)

function goNextStep() {
  errorMsg.value = ''
  if (step.value === 1) {
    step.value = 2
    return
  }
  if (step.value === 2) {
    if (form.fullName.trim().length < 3) {
      errorMsg.value = 'Nama lengkap minimal 3 karakter.'
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errorMsg.value = 'Masukkan alamat email aktif yang valid.'
      return
    }
    const targetLms = sameAsMainEmail.value ? form.email.trim() : form.lmsEmail.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetLms)) {
      errorMsg.value = 'Masukkan alamat Email Akun Plataran Sehat yang valid.'
      return
    }
    if (form.phone.replace(/\D/g, '').length < 8) {
      errorMsg.value = 'Nomor WhatsApp minimal 8 digit.'
      return
    }
    if (form.institution.trim().length < 2) {
      errorMsg.value = 'Nama institusi / rumah sakit wajib diisi.'
      return
    }
    if (needNikNow.value && nikDigitsCount.value !== 16) {
      errorMsg.value =
        'NIK 16 digit wajib diisi bagi peserta SKP Kemenkes (Plataran Sehat). Pilih "Peserta Umum / Mahasiswa (Non-SKP)" jika tidak mengajukan SKP.'
      return
    }
    step.value = 3
  }
}

const googleCalUrl = computed(() => {
  if (!target.value?.eventObj) return ''
  return buildGoogleCalendarTemplateUrl(target.value.eventObj, config.public.siteUrl)
})

const waConfirmUrl = computed(() => {
  if (!submittedReg.value) return '#'
  const waNum = (content.value.siteInfo.whatsappNumber || config.public.whatsappNumber).replace(/[^0-9]/g, '')
  const msg = buildRegistrationWaMessage(submittedReg.value, content.value.siteInfo.brandName)
  return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`
})

const trackingLink = computed(() => {
  if (!submittedReg.value) return '/cek-pendaftaran'
  const q = new URLSearchParams({
    code: submittedReg.value.bookingCode || submittedReg.value.id,
    v: submittedReg.value.email,
  })
  return `/cek-pendaftaran?${q.toString()}`
})

async function copyBookingCode() {
  if (!import.meta.client || !submittedReg.value?.bookingCode) return
  await navigator.clipboard.writeText(submittedReg.value.bookingCode)
  copiedCode.value = true
  setTimeout(() => (copiedCode.value = false), 2000)
}

async function handleSubmit() {
  if (!target.value) return
  if (!form.agreeDataAccuracy || !form.agreeTermsAndPrivacy) {
    errorMsg.value = 'Harap centang kedua persetujuan kebenaran data & Syarat Ketentuan sebelum mengirim.'
    return
  }
  errorMsg.value = ''
  submitting.value = true
  try {
    const cleanNik = form.nik.replace(/\D/g, '')
    const res = await $fetch<any>('/api/registrations', {
      method: 'POST',
      body: {
        eventId: target.value.eventId,
        eventTitle: target.value.eventTitle,
        programSlug: target.value.programSlug,
        fullName: form.fullName.trim(),
        certificateName: (form.certificateName || form.fullName).trim(),
        nik: cleanNik || '',
        email: form.email.trim(),
        lmsEmail: (sameAsMainEmail.value ? form.email : form.lmsEmail).trim(),
        phone: form.phone.trim(),
        institution: form.institution.trim(),
        city: form.city.trim(),
        profession: form.profession,
        requiresSkp: !nonSkpSelected.value,
        participantType: form.participantType,
        participantsCount: Number(form.participantsCount) || 1,
        companyLegalName: form.companyLegalName.trim(),
        companyNpwp: form.companyNpwp.trim(),
        financePicName: form.financePicName.trim(),
        financePicEmail: form.financePicEmail.trim(),
        billingTerm: form.participantType === 'Corporate' ? form.billingTerm : undefined,
        unitPrice: effectiveUnitPrice.value,
        paymentScheme: effectiveUnitPrice.value > 0 ? form.paymentScheme : 'free',
        voucherCode: form.voucherCode.trim(),
        agreeDataAccuracy: true,
        agreeTermsAndPrivacy: true,
        website: form.website,
        notes: form.notes.trim(),
      },
    })
    submittedReg.value = res.registration
    if (target.value.fromCart) {
      clearCart()
    }
  } catch (err: any) {
    errorMsg.value =
      err?.data?.statusMessage || err?.statusMessage || 'Gagal mengirim pendaftaran. Periksa kembali isian Anda.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen && target"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      @click.self="close"
    >
      <div class="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border hairline bg-white shadow-2xl">
        <!-- Modal Header -->
        <div class="sticky top-0 z-10 border-b hairline bg-white px-5 py-4 sm:px-6">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
                  {{ target.category || 'Pendaftaran Program' }}
                </span>
                <span
                  v-if="isCompletedEvent"
                  class="rounded bg-violet-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-700"
                >
                  Ajukan Batch Baru / In-House
                </span>
                <span
                  v-else-if="remainingSeats !== null && remainingSeats > 0"
                  class="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700"
                >
                  Tersisa {{ remainingSeats }} kursi
                </span>
                <span
                  v-else-if="remainingSeats === 0"
                  class="rounded bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800"
                >
                  Kuota Penuh · Daftar Tunggu (Waitlist)
                </span>
              </div>
              <h3 class="mt-1 text-base font-bold leading-snug text-[#0B1829] sm:text-lg">
                {{ target.eventTitle }}
              </h3>
              <p v-if="target.dateLabel || effectiveUnitPrice > 0" class="mt-0.5 font-mono text-xs text-slate-500">
                <span v-if="target.dateLabel">{{ target.dateLabel }}</span>
                <span v-if="target.dateLabel && effectiveUnitPrice > 0"> · </span>
                <span v-if="effectiveUnitPrice > 0" class="font-semibold text-[#0B1829]">
                  {{ formatIdr(effectiveUnitPrice) }} / peserta
                </span>
                <span v-else-if="target.dateLabel && !isCompletedEvent" class="font-semibold text-emerald-700">
                  · Gratis / Info Panitia
                </span>
              </p>
            </div>
            <button
              type="button"
              class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Tutup modal"
              @click="close"
            >
              <X class="h-5 w-5" />
            </button>
          </div>

          <!-- 3-Step Indicator (hidden on success state) -->
          <div v-if="!submittedReg" class="mt-3.5 grid grid-cols-3 gap-2">
            <button
              v-for="s in [
                { n: 1 as const, label: '1. Skema & Kuota' },
                { n: 2 as const, label: '2. Identitas LMS' },
                { n: 3 as const, label: '3. Konfirmasi' },
              ]"
              :key="s.n"
              type="button"
              class="rounded-lg border px-2.5 py-1.5 text-left font-heading text-[11px] font-semibold transition-colors"
              :class="
                step === s.n
                  ? 'border-[#068FED] bg-[#EEF7FE] text-[#0362A6]'
                  : step > s.n
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
              "
              @click="s.n < step ? (step = s.n) : null"
            >
              {{ s.label }}
            </button>
          </div>
        </div>

        <!-- SUCCESS STATE -->
        <div v-if="submittedReg" class="space-y-5 p-6">
          <div class="text-center">
            <div
              class="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
              :class="
                submittedReg.status === 'confirmed'
                  ? 'bg-emerald-50 text-emerald-600'
                  : submittedReg.status === 'waitlisted'
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-[#EEF7FE] text-[#068FED]'
              "
            >
              <CheckCircle2 class="h-6 w-6" />
            </div>
            <span
              class="mt-3 inline-block rounded-full px-3 py-1 font-heading text-[11px] font-bold"
              :style="{
                backgroundColor: getRegistrationStatusMeta(submittedReg.status).bg,
                color: getRegistrationStatusMeta(submittedReg.status).text,
              }"
            >
              {{ getRegistrationStatusMeta(submittedReg.status).label }}
            </span>
            <h4 class="mt-2 text-lg font-bold text-[#0B1829]">
              {{
                submittedReg.status === 'confirmed'
                  ? 'Pendaftaran Langsung Terkonfirmasi!'
                  : submittedReg.status === 'pending_payment'
                    ? 'Kursi Dikunci Sementara (Seat Hold)'
                    : submittedReg.status === 'waitlisted'
                      ? 'Tercatat di Daftar Tunggu Prioritas'
                      : 'Pengajuan Korporat / Batch Tercatat'
              }}
            </h4>

            <!-- Prominent Booking Code Box -->
            <div class="mx-auto mt-3 inline-flex items-center gap-2 rounded-lg border border-[#B8DDFB] bg-[#F5FAFF] px-4 py-2">
              <div class="text-left">
                <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Kode Booking Anda</p>
                <p class="font-mono text-base font-extrabold tracking-wider text-[#0362A6]">
                  {{ submittedReg.bookingCode }}
                </p>
              </div>
              <button
                type="button"
                class="rounded-md border border-[#B8DDFB] bg-white p-1.5 text-[#0374C4] hover:bg-[#EEF7FE]"
                title="Salin kode booking"
                @click="copyBookingCode"
              >
                <Check v-if="copiedCode" class="h-4 w-4 text-emerald-600" />
                <Copy v-else class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Summary details -->
          <div class="rounded-xl border hairline bg-[#FAFBFD] p-4 text-xs space-y-2">
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Peserta (Sertifikat)</span>
              <span class="font-semibold text-[#0B1829]">{{ submittedReg.certificateName }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Email Plataran Sehat</span>
              <span class="font-mono font-semibold text-[#0B1829]">{{ submittedReg.lmsEmail }}</span>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Jalur Layanan</span>
              <span class="font-semibold text-[#0B1829]">{{ getTrackLabel(submittedReg.track) }}</span>
            </div>
            <div v-if="submittedReg.totalAmount > 0" class="flex justify-between gap-2 border-t border-slate-200/80 pt-2">
              <span class="text-slate-500">
                {{ submittedReg.paymentScheme === 'dp_30' ? 'DP 30% Dibayar Sekarang' : 'Total Tagihan' }}
              </span>
              <span class="font-mono text-sm font-bold text-[#0B1829]">
                {{ formatIdr(submittedReg.payableNow || submittedReg.totalAmount) }}
              </span>
            </div>
            <div v-if="submittedReg.expiresAt && submittedReg.status === 'pending_payment'" class="flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
              <Clock class="h-3.5 w-3.5 shrink-0" />
              Batas waktu pembayaran &amp; unggah bukti:
              <strong>{{ new Date(submittedReg.expiresAt).toLocaleString('id-ID') }} WIB</strong>
            </div>
          </div>

          <!-- Payment Transfer Info when pending_payment -->
          <div
            v-if="submittedReg.status === 'pending_payment' && submittedReg.paymentInstructions"
            class="rounded-xl border border-[#B8DDFB] bg-[#F5FAFF] p-4 text-xs text-slate-700 space-y-1"
          >
            <p class="font-heading font-bold text-[#0362A6]">Instruksi Transfer Resmi ({{ submittedReg.paymentInstructions.legalEntity }})</p>
            <p>Bank: <strong>{{ submittedReg.paymentInstructions.bankName }}</strong></p>
            <p>No. Rekening: <strong class="font-mono">{{ submittedReg.paymentInstructions.bankAccountNumber }}</strong></p>
            <p>Atas Nama: <strong>{{ submittedReg.paymentInstructions.bankAccountHolder }}</strong></p>
            <p class="pt-1 text-[11px] text-slate-500">{{ submittedReg.paymentInstructions.taxNote }}</p>
          </div>

          <div class="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:justify-center">
            <NuxtLink
              :to="trackingLink"
              class="btn-primary !py-2.5 !px-4 !text-xs"
              @click="close"
            >
              <FileCheck2 class="h-4 w-4" />
              {{ submittedReg.status === 'pending_payment' ? 'Upload Bukti Bayar & Lihat Invoice' : 'Lihat Tiket & Status Pendaftaran' }}
            </NuxtLink>
            <a
              :href="waConfirmUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary !border-teal-200 !bg-teal-50 !py-2.5 !px-4 !text-xs !text-teal-800 hover:!bg-teal-100"
            >
              <MessageCircle class="h-4 w-4 text-teal-600" />
              Konfirmasi WhatsApp
            </a>
            <a
              v-if="googleCalUrl"
              :href="googleCalUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-secondary !py-2.5 !px-4 !text-xs"
            >
              <CalendarPlus class="h-4 w-4 text-[#068FED]" />
              Simpan ke Google Calendar
            </a>
          </div>
        </div>

        <!-- MULTI-STEP FORM -->
        <form v-else class="space-y-5 p-5 sm:p-6" @submit.prevent="step < 3 ? goNextStep() : handleSubmit()">
          <!-- Honeypot field (hidden from real users) -->
          <div class="sr-only" aria-hidden="true">
            <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" />
          </div>

          <div
            v-if="errorMsg"
            class="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
            <span>{{ errorMsg }}</span>
          </div>

          <!-- STEP 1: SKEMA, TIPE PESERTA & HARGA -->
          <div v-if="step === 1" class="space-y-4">
            <div class="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                class="rounded-xl border p-3.5 text-left transition-colors"
                :class="
                  form.participantType === 'Individual'
                    ? 'border-[#068FED] bg-[#F3FAFF]'
                    : 'hairline bg-white hover:bg-slate-50'
                "
                @click="form.participantType = 'Individual'"
              >
                <div class="flex items-center gap-2">
                  <Users class="h-4 w-4 text-[#068FED]" />
                  <span class="font-heading text-sm font-bold text-[#0B1829]">Individual / Tim Kecil</span>
                </div>
                <p class="mt-1 text-xs text-slate-500">
                  Pendaftaran peserta mandiri (gratis langsung terkonfirmasi; berbayar dengan Seat Hold 24 jam).
                </p>
              </button>

              <button
                type="button"
                class="rounded-xl border p-3.5 text-left transition-colors"
                :class="
                  form.participantType === 'Corporate'
                    ? 'border-[#068FED] bg-[#F3FAFF]'
                    : 'hairline bg-white hover:bg-slate-50'
                "
                @click="form.participantType = 'Corporate'"
              >
                <div class="flex items-center gap-2">
                  <Building2 class="h-4 w-4 text-[#068FED]" />
                  <span class="font-heading text-sm font-bold text-[#0B1829]">Korporat / RS / BUMN</span>
                </div>
                <p class="mt-1 text-xs text-slate-500">
                  Pendaftaran kolektif / In-House via PIC Instansi (mendukung PO, PKS, Invoice PT SHB Non-PKP &amp; e-Meterai).
                </p>
              </button>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Jumlah Peserta</label>
                <input
                  v-model.number="form.participantsCount"
                  type="number"
                  min="1"
                  max="500"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                />
                <p v-if="effectiveUnitPrice > 0" class="mt-1 text-[11px] text-slate-500">
                  Otomatis <strong>Diskon Kolektif 10%</strong> untuk pendaftaran ≥ 5 peserta sekaligus.
                </p>
              </div>

              <div v-if="effectiveUnitPrice > 0">
                <label class="mb-1 block text-xs font-semibold text-slate-700">Kode Promo / Early Bird (Opsional)</label>
                <div class="relative">
                  <Tag class="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    v-model="form.voucherCode"
                    type="text"
                    placeholder="Contoh: EARLYBIRD"
                    class="w-full rounded-lg border hairline py-2 pl-9 pr-3 font-mono text-xs uppercase focus:border-[#068FED] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <!-- Payment Scheme (for Paid B2C >= 5 jt -> DP 30% option) -->
            <div v-if="effectiveUnitPrice > 0 && form.participantType === 'Individual' && pricing.canUseDp" class="rounded-xl border hairline bg-[#FAFBFD] p-4">
              <p class="text-xs font-bold text-[#0B1829]">Skema Pembayaran Program Sertifikasi</p>
              <div class="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-white p-3" :class="form.paymentScheme === 'full' ? 'border-[#068FED]' : 'hairline'">
                  <input v-model="form.paymentScheme" type="radio" value="full" class="mt-0.5 accent-[#068FED]" />
                  <div>
                    <p class="text-xs font-bold text-[#0B1829]">Pelunasan Penuh (100%)</p>
                    <p class="font-mono text-xs font-semibold text-[#0374C4]">{{ formatIdr(pricing.totalAmount) }}</p>
                  </div>
                </label>
                <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border bg-white p-3" :class="form.paymentScheme === 'dp_30' ? 'border-[#068FED]' : 'hairline'">
                  <input v-model="form.paymentScheme" type="radio" value="dp_30" class="mt-0.5 accent-[#068FED]" />
                  <div>
                    <p class="text-xs font-bold text-[#0B1829]">DP / Booking Fee 30%</p>
                    <p class="font-mono text-xs font-semibold text-[#0374C4]">{{ formatIdr(Math.round(pricing.totalAmount * 0.3)) }}</p>
                    <p class="text-[10px] text-slate-500">Pelunasan sisa maks. H-7 kelas</p>
                  </div>
                </label>
              </div>
            </div>

            <!-- Corporate Billing Term -->
            <div v-if="form.participantType === 'Corporate'" class="rounded-xl border border-violet-200 bg-violet-50/50 p-4 space-y-2.5">
              <p class="text-xs font-bold text-violet-900">Pilihan Skema Penagihan Instansi / BUMN</p>
              <select
                v-model="form.billingTerm"
                class="w-full rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-medium text-[#0B1829] focus:border-[#068FED] focus:outline-none"
              >
                <option value="po_invoice">PO / SPK / PKS — Invoice &amp; e-Meterai PERURI PT. Smart Hospital Berkemajuan (Non-PKP)</option>
                <option value="dp_50">DP 50% di Awal + Pelunasan Maksimal H-3</option>
                <option value="full">Pelunasan Langsung 100% via Transfer Instansi</option>
              </select>
              <p class="text-[11px] leading-relaxed text-violet-800/80">
                Paket legalitas B2B/BUMN mencakup: Proforma &amp; Invoice e-Meterai PERURI, SK Pembentukan Eduverse (001/SK/SHB-DIR/XII/2024), Surat Pernyataan Non-PKP PT SHB, dan NPWP PT SHB. Daftar nama peserta kolektif dapat disusulkan paling lambat H-5.
              </p>
            </div>

            <!-- Waitlist notice -->
            <div v-if="isWaitlistMode" class="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p>
                Sisa kursi saat ini ({{ remainingSeats }}) kurang dari jumlah peserta yang diminta. Pendaftaran Anda akan masuk ke <strong>Daftar Tunggu (Waitlist)</strong> prioritas tanpa biaya dahulu.
              </p>
            </div>

            <!-- Live Pricing Summary -->
            <div class="rounded-xl border hairline bg-[#FAFBFD] p-4 text-xs space-y-1.5">
              <div class="flex justify-between">
                <span class="text-slate-500">Biaya Program ({{ pricing.participantsCount }} peserta)</span>
                <span class="font-mono font-semibold text-[#0B1829]">
                  {{ pricing.subtotal > 0 ? formatIdr(pricing.subtotal) : 'Gratis / Penawaran Khusus' }}
                </span>
              </div>
              <div v-if="pricing.discountAmount > 0" class="flex justify-between text-emerald-700">
                <span>{{ pricing.discountLabel }}</span>
                <span class="font-mono font-semibold">- {{ formatIdr(pricing.discountAmount) }}</span>
              </div>
              <div class="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#0B1829]">
                <span>
                  {{
                    form.participantType === 'Corporate' && form.billingTerm === 'po_invoice'
                      ? 'Estimasi Total (Tagihan via PO/Invoice)'
                      : form.paymentScheme === 'dp_30' && pricing.canUseDp
                        ? 'Nominal DP 30% Dibayar Sekarang'
                        : 'Total Investasi'
                  }}
                </span>
                <span class="font-mono text-[#0374C4]">
                  {{
                    pricing.totalAmount <= 0
                      ? 'Rp 0 (Gratis)'
                      : form.paymentScheme === 'dp_30' && pricing.canUseDp
                        ? formatIdr(pricing.payableNow)
                        : formatIdr(pricing.totalAmount)
                  }}
                </span>
              </div>
            </div>
          </div>

          <!-- STEP 2: IDENTITAS SIAKPEL & PLATARAN SEHAT -->
          <div v-else-if="step === 2" class="space-y-4">
            <div class="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">
                  {{ form.participantType === 'Corporate' ? 'Nama Lengkap PIC / Koordinator *' : 'Nama Lengkap (sesuai KTP) *' }}
                </label>
                <input
                  v-model="form.fullName"
                  type="text"
                  required
                  placeholder="Contoh: Rahma Putri"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap + Gelar (untuk Sertifikat) *</label>
                <input
                  v-model="form.certificateName"
                  type="text"
                  required
                  placeholder="Contoh: Ns. Rahma Putri, S.Kep."
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                  @input="certNameTouched = true"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Profesi (Standar SIAKPEL Kemenkes) *</label>
                <select
                  v-model="form.profession"
                  class="w-full rounded-lg border hairline bg-white px-3 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                >
                  <option v-for="prof in SIAKPEL_PROFESSIONS" :key="prof" :value="prof">{{ prof }}</option>
                </select>
              </div>

              <div>
                <div class="mb-1 flex items-center justify-between">
                  <label class="text-xs font-semibold text-slate-700">
                    NIK 16 Digit {{ needNikNow ? '*' : '(Opsional Non-SKP / PIC)' }}
                  </label>
                  <span
                    class="font-mono text-[10px]"
                    :class="nikDigitsCount === 16 ? 'font-bold text-emerald-600' : 'text-slate-400'"
                  >
                    {{ nikDigitsCount }}/16 digit
                  </span>
                </div>
                <input
                  v-model="form.nik"
                  type="text"
                  inputmode="numeric"
                  maxlength="16"
                  :required="needNikNow"
                  placeholder="3404xxxxxxxxxxxx"
                  class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <!-- SKP Profession Advisory Banner -->
              <div
                v-if="!skpAdvisory.eligible && skpAdvisory.warning"
                class="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:col-span-2"
              >
                <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{{ skpAdvisory.warning }}</span>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Email Aktif *</label>
                <input
                  v-model="form.email"
                  type="email"
                  required
                  placeholder="nama@instansi.id"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Nomor WhatsApp Aktif *</label>
                <input
                  v-model="form.phone"
                  type="tel"
                  required
                  placeholder="0812xxxxxxxx"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm tabular-nums focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <!-- Plataran Sehat LMS Email -->
              <div class="rounded-lg border border-[#B8DDFB] bg-[#F5FAFF] p-3.5 sm:col-span-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label class="text-xs font-bold text-[#0362A6]">
                    Email Akun LMS Plataran Sehat / SatuSehat SDMK *
                  </label>
                  <label class="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <input v-model="sameAsMainEmail" type="checkbox" class="h-3.5 w-3.5 rounded accent-[#068FED]" />
                    Sama dengan Email Aktif
                  </label>
                </div>
                <input
                  v-model="form.lmsEmail"
                  type="email"
                  required
                  :readonly="sameAsMainEmail"
                  placeholder="email-akun-plataran-sehat@gmail.com"
                  class="mt-2 w-full rounded-lg border border-[#B8DDFB] px-3 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                  :class="sameAsMainEmail ? 'bg-white/70 text-slate-500' : 'bg-white text-[#0B1829]'"
                />
                <p class="mt-1.5 text-[11px] leading-relaxed text-[#0362A6]/85">
                  Pastikan email ini persis sama dengan akun <strong>lms.kemkes.go.id</strong> Anda agar proses <em>enroll</em> kelas &amp; penerbitan SKP Kemenkes tidak gagal.
                </p>
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Institusi / Rumah Sakit / Fasyankes *</label>
                <input
                  v-model="form.institution"
                  type="text"
                  required
                  placeholder="RS / Klinik / Puskesmas / Kampus"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-semibold text-slate-700">Kota / Provinsi</label>
                <input
                  v-model="form.city"
                  type="text"
                  placeholder="Contoh: Sleman, DI Yogyakarta"
                  class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                />
              </div>

              <!-- Extra Corporate Fields -->
              <template v-if="form.participantType === 'Corporate'">
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Badan Hukum (untuk Invoice)</label>
                  <input
                    v-model="form.companyLegalName"
                    type="text"
                    placeholder="Contoh: PT Kereta Api Indonesia (Persero)"
                    class="w-full rounded-lg border hairline px-3.5 py-2 text-sm focus:border-[#068FED] focus:outline-none"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-semibold text-slate-700">NPWP Instansi (Opsional)</label>
                  <input
                    v-model="form.companyNpwp"
                    type="text"
                    placeholder="01.xxx.xxx.x-xxx.000"
                    class="w-full rounded-lg border hairline px-3.5 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
                  />
                </div>
              </template>
            </div>
          </div>

          <!-- STEP 3: REVIEW & PERSETUJUAN ATURAN -->
          <div v-else class="space-y-4">
            <div class="rounded-xl border hairline bg-[#FAFBFD] p-4 text-xs space-y-2">
              <p class="font-heading text-xs font-bold uppercase tracking-wider text-[#0374C4]">Ringkasan Pendaftaran</p>
              <div class="grid gap-1.5 sm:grid-cols-2">
                <p><span class="text-slate-500">Nama Sertifikat:</span> <strong>{{ form.certificateName || form.fullName }}</strong></p>
                <p><span class="text-slate-500">Profesi:</span> <strong>{{ form.profession }}</strong></p>
                <p><span class="text-slate-500">Email LMS:</span> <strong class="font-mono">{{ sameAsMainEmail ? form.email : form.lmsEmail }}</strong></p>
                <p><span class="text-slate-500">Institusi:</span> <strong>{{ form.institution }}</strong></p>
                <p><span class="text-slate-500">Jumlah / Tipe:</span> <strong>{{ form.participantsCount }} peserta ({{ form.participantType }})</strong></p>
                <p>
                  <span class="text-slate-500">Tagihan:</span>
                  <strong class="font-mono text-[#0374C4]">
                    {{ pricing.totalAmount <= 0 ? 'Gratis (Auto-Confirmed)' : formatIdr(pricing.payableNow || pricing.totalAmount) }}
                  </strong>
                </p>
              </div>
            </div>

            <!-- Concise Eduverse Policy Rules Box -->
            <div class="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 space-y-1.5">
              <p class="flex items-center gap-1.5 font-heading font-bold text-[#0B1829]">
                <ShieldCheck class="h-4 w-4 text-[#068FED]" />
                Ringkasan Aturan &amp; Kepatuhan Eduverse Health
              </p>
              <ul class="list-disc space-y-1 pl-4 text-[11px] leading-relaxed">
                <li><strong>Seat Hold 24 Jam:</strong> Untuk program berbayar, kursi dikunci 24 jam (6 jam bila H-2/H-1) sejak pendaftaran hingga bukti transfer diunggah &amp; diverifikasi.</li>
                <li><strong>Kebijakan Pembatalan &amp; Refund:</strong> Pembayaran bersifat <em>non-refundable</em> bagi pembatalan sepihak. Refund 100% (maks. 30 hari kerja) berlaku bila terjadi pembatalan/perubahan jadwal sepihak dari Eduverse Health.</li>
                <li><strong>Substitusi Peserta:</strong> Penggantian peserta diperbolehkan gratis 1× paling lambat <strong>H-3</strong> sebelum data di-<em>enroll</em> ke LMS Plataran Sehat.</li>
                <li><strong>Privasi Data (UU PDP):</strong> NIK &amp; Email LMS hanya digunakan untuk administrasi pelatihan, SIAKPEL, dan penerbitan sertifikat Kemenkes RI.</li>
              </ul>
            </div>

            <div>
              <label class="mb-1 block text-xs font-semibold text-slate-700">Catatan Tambahan (Opsional)</label>
              <textarea
                v-model="form.notes"
                rows="2"
                placeholder="Permintaan invoice instansi, jadwal khusus, atau catatan lainnya..."
                class="w-full rounded-lg border hairline px-3.5 py-2 text-xs focus:border-[#068FED] focus:outline-none"
              />
            </div>

            <!-- 2 Mandatory Checkboxes -->
            <div class="space-y-2.5 rounded-xl border border-[#B8DDFB] bg-[#F5FAFF] p-4">
              <label class="flex cursor-pointer items-start gap-2.5 text-xs text-[#0B1829]">
                <input
                  v-model="form.agreeDataAccuracy"
                  type="checkbox"
                  required
                  class="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#068FED]"
                />
                <span>
                  Saya menyatakan <strong>Nama Lengkap + Gelar, NIK, dan Email Akun Plataran Sehat</strong> yang diisi sudah benar untuk keperluan pendaftaran kelas &amp; penerbitan SKP Kemenkes RI.
                </span>
              </label>

              <label class="flex cursor-pointer items-start gap-2.5 text-xs text-[#0B1829]">
                <input
                  v-model="form.agreeTermsAndPrivacy"
                  type="checkbox"
                  required
                  class="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#068FED]"
                />
                <span>
                  Saya menyetujui
                  <NuxtLink to="/terms-of-conditions" target="_blank" class="font-semibold text-[#0374C4] underline">
                    Syarat &amp; Ketentuan
                  </NuxtLink>
                  (kebijakan non-refundable, refund 30 hari kerja, &amp; substitusi) serta
                  <NuxtLink to="/privacy-policy" target="_blank" class="font-semibold text-[#0374C4] underline">
                    Kebijakan Privasi (UU PDP)
                  </NuxtLink>
                  Eduverse Health.
                </span>
              </label>
            </div>
          </div>

          <!-- Footer Navigation -->
          <div class="flex items-center justify-between gap-3 border-t hairline pt-4">
            <button
              v-if="step > 1"
              type="button"
              class="btn-secondary !py-2 !px-4 !text-xs"
              @click="step = (step - 1) as 1 | 2"
            >
              <ArrowLeft class="h-3.5 w-3.5" />
              Kembali
            </button>
            <button v-else type="button" class="btn-secondary !py-2 !px-4 !text-xs" @click="close">
              Batal
            </button>

            <button
              v-if="step < 3"
              type="submit"
              class="btn-primary !py-2 !px-5 !text-xs"
            >
              Lanjut
              <ArrowRight class="h-3.5 w-3.5" />
            </button>
            <button
              v-else
              type="submit"
              class="btn-primary !py-2.5 !px-5 !text-xs"
              :disabled="submitting || !form.agreeDataAccuracy || !form.agreeTermsAndPrivacy"
            >
              {{
                submitting
                  ? 'Memproses Pendaftaran...'
                  : isWaitlistMode
                    ? 'Masuk Daftar Tunggu'
                    : pricing.totalAmount <= 0 && form.participantType === 'Individual' && !isCompletedEvent
                      ? 'Konfirmasi Pendaftaran Gratis'
                      : 'Kirim & Kunci Kursi'
              }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

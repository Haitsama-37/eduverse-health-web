<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-vue-next'
import type { LegalContent, PaymentMethodItem, SiteInfoContent } from '#shared/types/eduverse'

const props = defineProps<{
  siteInfo: SiteInfoContent
  paymentMethods: PaymentMethodItem[]
  legal: LegalContent
}>()

const emit = defineEmits<{
  saved: []
}>()

const infoDraft = ref<SiteInfoContent>(structuredClone(props.siteInfo))
const paymentsDraft = ref<PaymentMethodItem[]>(structuredClone(props.paymentMethods || []))
const legalDraft = ref<LegalContent>(structuredClone(props.legal))

const savingSection = ref('')
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

watch(() => props.siteInfo, v => { infoDraft.value = structuredClone(v) }, { deep: true })
watch(() => props.paymentMethods, v => { paymentsDraft.value = structuredClone(v || []) }, { deep: true })
watch(() => props.legal, v => { legalDraft.value = structuredClone(v) }, { deep: true })

async function saveSection(section: 'siteInfo' | 'paymentMethods' | 'legal', payload: Record<string, any> | any[], label: string) {
  savingSection.value = section
  feedback.value = null
  try {
    await $fetch(`/api/admin/content/${section}`, { method: 'PUT', body: payload })
    feedback.value = { type: 'success', text: `${label} berhasil disimpan dan diperbarui di seluruh halaman.` }
    emit('saved')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || `Gagal menyimpan ${label}.` }
  } finally {
    savingSection.value = ''
  }
}
</script>

<template>
  <div class="space-y-6">
    <div
      v-if="feedback"
      class="flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium"
      :class="feedback.type === 'success' ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-red-200 bg-red-50 text-red-700'"
    >
      <CheckCircle2 v-if="feedback.type === 'success'" class="h-4 w-4 shrink-0" />
      <span>{{ feedback.text }}</span>
    </div>

    <!-- 1. SITE IDENTITY & CONTACT -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('siteInfo', infoDraft, 'Identitas, Akreditasi & Kontak')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Global Settings</span>
          <h3 class="text-base font-bold text-[#0B1829]">Identitas Lembaga, Akreditasi, Kontak &amp; Logo</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'siteInfo'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'siteInfo' ? 'Menyimpan...' : 'Simpan Pengaturan' }}
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Brand</label>
          <input v-model="infoDraft.brandName" type="text" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Lengkap Institusi</label>
          <input v-model="infoDraft.fullTitle" type="text" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Tagline</label>
          <input v-model="infoDraft.tagline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Badan Usaha (Footer Copyright)</label>
          <input v-model="infoDraft.legalEntity" type="text" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Label Akreditasi</label>
          <input v-model="infoDraft.accreditationLabel" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nomor SK Akreditasi Kemenkes RI</label>
          <input v-model="infoDraft.accreditationNumber" type="text" class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Alamat Head Office</label>
          <input v-model="infoDraft.address" type="text" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Telepon (Tampilan)</label>
          <input v-model="infoDraft.phoneDisplay" type="text" required class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nomor WhatsApp (Format 628...)</label>
          <input v-model="infoDraft.whatsappNumber" type="text" required class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Pesan Default Tombol WhatsApp</label>
          <input v-model="infoDraft.whatsappText" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Email Resmi (Info)</label>
          <input v-model="infoDraft.email" type="email" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Email Pendaftaran Course</label>
          <input v-model="infoDraft.courseEmail" type="email" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">URL Instagram</label>
          <input v-model="infoDraft.instagram" type="url" class="w-full rounded-lg border hairline px-3 py-2 font-mono text-xs" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Handle Instagram</label>
          <input v-model="infoDraft.instagramHandle" type="text" class="w-full rounded-lg border hairline px-3 py-2 font-mono text-xs" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Singkat Footer</label>
          <textarea v-model="infoDraft.footerDesc" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>

        <!-- Rekening Transfer Resmi & Info Pajak PT SHB -->
        <div class="sm:col-span-2 border-t hairline pt-4">
          <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">
            Instruksi Pembayaran &amp; Billing (Tampil di Proforma Invoice &amp; Cek Pendaftaran)
          </p>
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nama Bank Resmi</label>
          <input v-model="infoDraft.bankName" type="text" placeholder="Bank Syariah Indonesia (BSI)" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Nomor Rekening Resmi</label>
          <input v-model="infoDraft.bankAccountNumber" type="text" placeholder="Nomor rekening PT. Smart Hospital Berkemajuan" class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Atas Nama Rekening</label>
          <input v-model="infoDraft.bankAccountHolder" type="text" placeholder="PT. Smart Hospital Berkemajuan" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Catatan Pajak / Non-PKP</label>
          <input v-model="infoDraft.taxNote" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
        </div>

        <AdminImageField v-model="infoDraft.logoLight" label="Logo Header (Latar Terang)" />
        <AdminImageField v-model="infoDraft.logoDark" label="Logo Footer (Latar Gelap)" />
      </div>
    </form>

    <!-- 2. PAYMENT METHODS -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('paymentMethods', paymentsDraft.filter(p => p.name.trim() && p.image.trim()), 'Metode Pembayaran')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Footer Assets</span>
          <h3 class="text-base font-bold text-[#0B1829]">Logo Metode Pembayaran ({{ paymentsDraft.length }})</h3>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="btn-secondary !py-1.5 !px-3 !text-xs"
            @click="paymentsDraft.push({ name: 'Bank Baru', image: '/images/payments/qris.webp' })"
          >
            <Plus class="h-3.5 w-3.5" />
            Tambah Logo
          </button>
          <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'paymentMethods'">
            <Save class="h-3.5 w-3.5" />
            Simpan Pembayaran
          </button>
        </div>
      </div>

      <div class="grid gap-3 md:grid-cols-2">
        <div v-for="(pm, idx) in paymentsDraft" :key="idx" class="rounded-lg border hairline bg-[#FAFBFD] p-3.5 space-y-2.5">
          <div class="flex items-center gap-2">
            <input v-model="pm.name" type="text" placeholder="Nama Bank / QRIS" class="flex-1 rounded border hairline bg-white px-2.5 py-1.5 text-xs font-semibold" />
            <button type="button" class="rounded border hairline bg-white p-1.5 text-red-600 hover:bg-red-50" @click="paymentsDraft.splice(idx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
          <AdminImageField v-model="pm.image" label="" />
        </div>
      </div>
    </form>

    <!-- 3. TERMS & PRIVACY POLICY -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-5"
      @submit.prevent="saveSection('legal', legalDraft, 'Syarat Ketentuan & Kebijakan Privasi')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Legal Pages</span>
          <h3 class="text-base font-bold text-[#0B1829]">Terms of Conditions &amp; Privacy Policy</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'legal'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'legal' ? 'Menyimpan...' : 'Simpan Legal' }}
        </button>
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600">Terms of Conditions</h4>
          <button
            type="button"
            class="text-xs font-semibold text-[#0374C4] hover:underline"
            @click="legalDraft.termsSections.push({ title: 'Pasal Baru', items: ['Isi ketentuan...'] })"
          >
            + Tambah Pasal
          </button>
        </div>
        <textarea v-model="legalDraft.termsIntro" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />

        <div v-for="(sec, sIdx) in legalDraft.termsSections" :key="sIdx" class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-2">
          <div class="flex items-center gap-2">
            <input v-model="sec.title" type="text" class="flex-1 rounded border hairline bg-white px-2.5 py-1.5 text-xs font-bold" />
            <button type="button" class="rounded border hairline bg-white p-1 text-red-600" @click="legalDraft.termsSections.splice(sIdx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
          <div v-for="(_, iIdx) in sec.items" :key="iIdx" class="flex gap-2">
            <textarea v-model="sec.items[iIdx]" rows="2" class="flex-1 rounded border hairline bg-white px-2.5 py-1.5 text-xs" />
            <button type="button" class="self-start rounded border hairline bg-white p-1 text-slate-400 hover:text-red-600" @click="sec.items.splice(iIdx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
          <button type="button" class="text-[11px] font-semibold text-[#0374C4] hover:underline" @click="sec.items.push('')">
            + Tambah Poin
          </button>
        </div>
      </div>

      <div class="space-y-3 border-t hairline pt-5">
        <div class="flex items-center justify-between">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-600">Privacy Policy</h4>
          <button
            type="button"
            class="text-xs font-semibold text-[#0374C4] hover:underline"
            @click="legalDraft.privacySections.push({ title: 'Bagian Baru', items: ['Isi kebijakan...'] })"
          >
            + Tambah Bagian
          </button>
        </div>
        <textarea v-model="legalDraft.privacyIntro" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
        <div v-for="(sec, pIdx) in legalDraft.privacySections" :key="pIdx" class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-2">
          <div class="flex items-center gap-2">
            <input v-model="sec.title" type="text" class="flex-1 rounded border hairline bg-white px-2.5 py-1.5 text-xs font-bold" />
            <button type="button" class="rounded border hairline bg-white p-1 text-red-600" @click="legalDraft.privacySections.splice(pIdx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
          <div v-for="(_, iIdx) in sec.items" :key="iIdx" class="flex gap-2">
            <textarea v-model="sec.items[iIdx]" rows="2" class="flex-1 rounded border hairline bg-white px-2.5 py-1.5 text-xs" />
            <button type="button" class="self-start rounded border hairline bg-white p-1 text-slate-400 hover:text-red-600" @click="sec.items.splice(iIdx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </form>
  </div>
</template>

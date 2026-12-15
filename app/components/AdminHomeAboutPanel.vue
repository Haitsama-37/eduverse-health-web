<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, Plus, Save, Trash2 } from 'lucide-vue-next'
import type {
  AboutUsContent,
  CorporateCtaContent,
  HeroContent,
  WhyChooseSectionContent,
} from '#shared/types/eduverse'

const props = defineProps<{
  hero: HeroContent
  about: AboutUsContent
  whyChoose: WhyChooseSectionContent
  corporateCta: CorporateCtaContent
}>()

const emit = defineEmits<{
  saved: []
}>()

const heroDraft = ref<HeroContent>(structuredClone(props.hero))
const aboutDraft = ref<AboutUsContent>(structuredClone(props.about))
const whyDraft = ref<WhyChooseSectionContent>(structuredClone(props.whyChoose))
const ctaDraft = ref<CorporateCtaContent>(structuredClone(props.corporateCta))

const savingSection = ref('')
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

watch(() => props.hero, v => { heroDraft.value = structuredClone(v) }, { deep: true })
watch(() => props.about, v => { aboutDraft.value = structuredClone(v) }, { deep: true })
watch(() => props.whyChoose, v => { whyDraft.value = structuredClone(v) }, { deep: true })
watch(() => props.corporateCta, v => { ctaDraft.value = structuredClone(v) }, { deep: true })

async function saveSection(section: 'hero' | 'about' | 'whyChoose' | 'corporateCta', payload: Record<string, any>, label: string) {
  savingSection.value = section
  feedback.value = null
  try {
    await $fetch(`/api/admin/content/${section}`, {
      method: 'PUT',
      body: payload,
    })
    feedback.value = { type: 'success', text: `Bagian "${label}" berhasil disimpan dan tayang langsung.` }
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

    <!-- 1. HERO SECTION -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('hero', heroDraft, 'Hero Landing Page')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Section 01</span>
          <h3 class="text-base font-bold text-[#0B1829]">Hero Banner &amp; Metrik Utama</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'hero'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'hero' ? 'Menyimpan...' : 'Simpan Hero' }}
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Judul Utama Baris 1</label>
          <input v-model="heroDraft.titlePrimary" type="text" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Judul Aksen (Italic Biru)</label>
          <input v-model="heroDraft.titleAccent" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Hero</label>
          <textarea v-model="heroDraft.description" rows="2" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Tombol Utama Label &amp; Link</label>
          <div class="grid grid-cols-2 gap-2">
            <input v-model="heroDraft.primaryCtaLabel" type="text" class="rounded-lg border hairline px-3 py-2 text-xs" />
            <input v-model="heroDraft.primaryCtaLink" type="text" class="rounded-lg border hairline px-3 py-2 font-mono text-xs" />
          </div>
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Tombol Sekunder Label &amp; Link</label>
          <div class="grid grid-cols-2 gap-2">
            <input v-model="heroDraft.secondaryCtaLabel" type="text" class="rounded-lg border hairline px-3 py-2 text-xs" />
            <input v-model="heroDraft.secondaryCtaLink" type="text" class="rounded-lg border hairline px-3 py-2 font-mono text-xs" />
          </div>
        </div>
        <div class="sm:col-span-2">
          <AdminImageField v-model="heroDraft.image" label="Gambar Utama Hero" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Caption Badge Gambar</label>
          <input v-model="heroDraft.imageBadge" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Info Fasilitas</label>
            <input v-model="heroDraft.facilityValue" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Info Sinkronisasi</label>
            <input v-model="heroDraft.syncValue" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-xs" />
          </div>
        </div>
      </div>

      <!-- 3 Hero Metrics -->
      <div class="rounded-lg border hairline bg-[#FAFBFD] p-4">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-[#0B1829]">Metrik Sorotan Hero</span>
          <button
            type="button"
            class="text-xs font-semibold text-[#0374C4] hover:underline"
            @click="heroDraft.metrics.push({ value: '100+', label: 'Label baru' })"
          >
            + Tambah Metrik
          </button>
        </div>
        <div class="mt-2.5 grid gap-3 sm:grid-cols-3">
          <div v-for="(m, idx) in heroDraft.metrics" :key="idx" class="rounded-lg border hairline bg-white p-3 space-y-2">
            <div class="flex items-center gap-2">
              <input v-model="m.value" type="text" placeholder="19+" class="w-20 rounded border hairline px-2 py-1 font-mono text-xs font-bold" />
              <button
                v-if="heroDraft.metrics.length > 1"
                type="button"
                class="ml-auto text-slate-400 hover:text-red-600"
                @click="heroDraft.metrics.splice(idx, 1)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
            <input v-model="m.label" type="text" class="w-full rounded border hairline px-2 py-1 text-xs" />
          </div>
        </div>
      </div>
    </form>

    <!-- 2. ABOUT US (HOME + FULL PAGE) -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('about', aboutDraft, 'About Us & Profil Lembaga')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Section 02</span>
          <h3 class="text-base font-bold text-[#0B1829]">About Us (Beranda &amp; Halaman `/about-us`)</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'about'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'about' ? 'Menyimpan...' : 'Simpan About Us' }}
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Judul About di Beranda</label>
          <input v-model="aboutDraft.homeHeadline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Aksen Judul Beranda</label>
          <input v-model="aboutDraft.homeHeadlineAccent" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Paragraf 1 Beranda</label>
          <textarea v-model="aboutDraft.homeParagraph1" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Paragraf 2 Beranda</label>
          <textarea v-model="aboutDraft.homeParagraph2" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <AdminImageField v-model="aboutDraft.homeImage" label="Foto About di Beranda" />
        <AdminImageField v-model="aboutDraft.heroImage" label="Banner Hero Halaman /about-us" />

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Headline Halaman /about-us</label>
          <input v-model="aboutDraft.headline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Subheadline Halaman /about-us</label>
          <input v-model="aboutDraft.subheadline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Visi Lembaga</label>
          <textarea v-model="aboutDraft.vision" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
      </div>

      <!-- Missions -->
      <div class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-[#0B1829]">Daftar Misi</span>
          <button type="button" class="text-xs font-semibold text-[#0374C4] hover:underline" @click="aboutDraft.missions.push('')">
            + Tambah Misi
          </button>
        </div>
        <div v-for="(_, idx) in aboutDraft.missions" :key="idx" class="flex gap-2">
          <input v-model="aboutDraft.missions[idx]" type="text" class="flex-1 rounded border hairline bg-white px-3 py-1.5 text-xs" />
          <button type="button" class="rounded border hairline bg-white px-2 text-red-600" @click="aboutDraft.missions.splice(idx, 1)">
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <!-- Omni-learning Methodologies -->
      <div class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-2.5">
        <span class="text-xs font-bold text-[#0B1829]">Metode Omni-Learning (Beranda &amp; About Us)</span>
        <div class="grid gap-3 md:grid-cols-3">
          <div v-for="(m, idx) in aboutDraft.methodologies" :key="idx" class="rounded-lg border hairline bg-white p-3 space-y-2">
            <input v-model="m.title" type="text" class="w-full rounded border hairline px-2.5 py-1.5 text-xs font-bold" />
            <textarea v-model="m.description" rows="2" class="w-full rounded border hairline px-2.5 py-1.5 text-xs" />
          </div>
        </div>
      </div>

      <!-- Gallery Images -->
      <div class="rounded-lg border hairline bg-[#FAFBFD] p-4 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-[#0B1829]">Galeri Foto Kegiatan (/about-us)</span>
          <button
            type="button"
            class="text-xs font-semibold text-[#0374C4] hover:underline"
            @click="aboutDraft.galleryImages.push('/images/about/gallery-1.webp')"
          >
            + Tambah Foto
          </button>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div v-for="(_, gIdx) in aboutDraft.galleryImages" :key="gIdx" class="rounded-lg border hairline bg-white p-3">
            <AdminImageField v-model="aboutDraft.galleryImages[gIdx]!" :label="`Foto Galeri ${gIdx + 1}`" />
            <button
              type="button"
              class="mt-2 text-[11px] font-semibold text-red-600 hover:underline"
              @click="aboutDraft.galleryImages.splice(gIdx, 1)"
            >
              Hapus Foto
            </button>
          </div>
        </div>
      </div>
    </form>

    <!-- 3. WHY CHOOSE + SIMULATION ROOM -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('whyChoose', whyDraft, 'Why Choose Eduverse')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Section 03</span>
          <h3 class="text-base font-bold text-[#0B1829]">Why Choose Eduverse &amp; Simulation Room</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'whyChoose'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'whyChoose' ? 'Menyimpan...' : 'Simpan Keunggulan' }}
        </button>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Judul</label>
          <input v-model="whyDraft.headline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Aksen Judul</label>
          <input v-model="whyDraft.headlineAccent" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Pengantar</label>
          <textarea v-model="whyDraft.intro" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <AdminImageField v-model="whyDraft.facilityImage" label="Foto Fasilitas / Simulation Room" />
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Caption Foto Fasilitas</label>
          <input v-model="whyDraft.facilityCaption" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
      </div>

      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-[#0B1829]">Poin Keunggulan</span>
          <button
            type="button"
            class="inline-flex items-center gap-1 text-xs font-semibold text-[#0374C4] hover:underline"
            @click="whyDraft.items.push({ number: `0${whyDraft.items.length + 1}`, title: '', description: '' })"
          >
            <Plus class="h-3.5 w-3.5" />
            Tambah Poin
          </button>
        </div>
        <div v-for="(item, idx) in whyDraft.items" :key="idx" class="grid gap-3 rounded-lg border hairline bg-[#FAFBFD] p-4 sm:grid-cols-12">
          <div class="sm:col-span-2">
            <input v-model="item.number" type="text" class="w-full rounded border hairline bg-white px-2.5 py-1.5 font-mono text-xs font-bold" />
          </div>
          <div class="space-y-2 sm:col-span-9">
            <input v-model="item.title" type="text" placeholder="Judul keunggulan" class="w-full rounded border hairline bg-white px-3 py-1.5 text-xs font-bold" />
            <textarea v-model="item.description" rows="2" class="w-full rounded border hairline bg-white px-3 py-1.5 text-xs" />
          </div>
          <div class="flex items-start justify-end sm:col-span-1">
            <button type="button" class="rounded border hairline bg-white p-1.5 text-red-600 hover:bg-red-50" @click="whyDraft.items.splice(idx, 1)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </form>

    <!-- 4. CORPORATE B2B CTA -->
    <form
      class="rounded-xl border hairline bg-white p-6 space-y-4"
      @submit.prevent="saveSection('corporateCta', ctaDraft, 'CTA Corporate & In-House')"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Section 04</span>
          <h3 class="text-base font-bold text-[#0B1829]">Banner CTA In-House Training / Corporate</h3>
        </div>
        <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'corporateCta'">
          <Save class="h-3.5 w-3.5" />
          {{ savingSection === 'corporateCta' ? 'Menyimpan...' : 'Simpan CTA' }}
        </button>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Label Atas (Eyebrow)</label>
          <input v-model="ctaDraft.eyebrow" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Teks Tombol</label>
          <input v-model="ctaDraft.buttonLabel" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Headline CTA</label>
          <input v-model="ctaDraft.headline" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi</label>
          <textarea v-model="ctaDraft.description" rows="2" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-vue-next'
import type { ProgramItem } from '#shared/types/eduverse'
import { TRAINING_CATEGORIES, formatIdr, slugify } from '#shared/utils/calendar'

const props = defineProps<{
  programs: ProgramItem[]
}>()

const emit = defineEmits<{
  saved: []
}>()

const list = ref<ProgramItem[]>([])
const editingIdx = ref<number | null>(null)
const draft = ref<ProgramItem | null>(null)
const saving = ref(false)
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

watch(
  () => props.programs,
  (val) => {
    list.value = structuredClone(val || [])
  },
  { immediate: true, deep: true },
)

function startAdd() {
  editingIdx.value = -1
  draft.value = {
    id: `prog-${Date.now().toString(36)}`,
    slug: '',
    code: 'NEW',
    title: '',
    category: 'Certification',
    price: 5000000,
    scheduleLabel: 'Batch 2026 Tersedia',
    startDate: '2026-12-01',
    endDate: '2026-12-30',
    format: 'Hybrid',
    partner: 'RS PKU Muhammadiyah Gamping',
    image: '/images/programs/hemodyalisis-nurse.webp',
    shortDescription: '',
    fullDescription: '',
    benefits: [
      'Learn best practices and proven theory',
      'Free e-learning',
      'Competence certificate',
      'E-completion certificate',
    ],
    modules: [
      { title: 'Course 1 – Fundamental Concepts', topics: ['Topik Pembelajaran 1', 'Topik Pembelajaran 2'] },
    ],
    published: true,
  }
}

function startEdit(idx: number) {
  editingIdx.value = idx
  draft.value = structuredClone(list.value[idx]!)
}

function syncSlug() {
  if (draft.value && !draft.value.slug && draft.value.title) {
    draft.value.slug = slugify(draft.value.title)
  }
}

function cancelEdit() {
  editingIdx.value = null
  draft.value = null
}

function addBenefit() {
  draft.value?.benefits.push('')
}

function removeBenefit(idx: number) {
  draft.value?.benefits.splice(idx, 1)
}

function addModule() {
  draft.value?.modules.push({ title: `Course ${(draft.value?.modules.length || 0) + 1} – `, topics: [''] })
}

function removeModule(idx: number) {
  draft.value?.modules.splice(idx, 1)
}

function addTopic(modIdx: number) {
  draft.value?.modules[modIdx]?.topics.push('')
}

function removeTopic(modIdx: number, tIdx: number) {
  draft.value?.modules[modIdx]?.topics.splice(tIdx, 1)
}

async function persistList(nextList: ProgramItem[], successMsg: string) {
  saving.value = true
  feedback.value = null
  try {
    await $fetch('/api/admin/content/programs', {
      method: 'PUT',
      body: nextList,
    })
    feedback.value = { type: 'success', text: successMsg }
    emit('saved')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan program.' }
  } finally {
    saving.value = false
  }
}

async function commitDraft() {
  if (!draft.value) return
  const item = structuredClone(draft.value)
  item.slug = (item.slug || slugify(item.title)).trim()
  item.benefits = item.benefits.map(b => b.trim()).filter(Boolean)
  item.modules = item.modules
    .map(m => ({
      title: m.title.trim(),
      topics: m.topics.map(t => t.trim()).filter(Boolean),
    }))
    .filter(m => m.title)

  const next = structuredClone(list.value)
  if (editingIdx.value === -1) {
    next.push(item)
  } else if (editingIdx.value !== null) {
    next[editingIdx.value] = item
  }

  await persistList(next, `Program "${item.title}" berhasil disimpan dan tayang langsung di website.`)
  if (feedback.value?.type === 'success') {
    list.value = next
    cancelEdit()
  }
}

async function moveItem(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= list.value.length) return
  const next = structuredClone(list.value)
  const tmp = next[idx]!
  next[idx] = next[target]!
  next[target] = tmp
  list.value = next
  await persistList(next, 'Urutan program diperbarui.')
}

async function deleteItem(idx: number) {
  const target = list.value[idx]
  if (!target) return
  if (import.meta.client && !window.confirm(`Hapus program "${target.title}"?`)) return
  const next = list.value.filter((_, i) => i !== idx)
  list.value = next
  await persistList(next, `Program "${target.title}" dihapus.`)
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border hairline bg-white p-5">
      <div>
        <h3 class="text-base font-bold text-[#0B1829]">Program Sertifikasi &amp; Silabus Kurikulum</h3>
        <p class="mt-0.5 text-xs text-slate-500">
          Tambah, ubah harga, foto, benefit, dan silabus 3-Course secara dinamis. Perubahan langsung memperbarui Landing Page &amp; halaman `/programs/[slug]`.
        </p>
      </div>
      <button type="button" class="btn-primary !py-2 !px-4 !text-xs" @click="startAdd">
        <Plus class="h-4 w-4" />
        Tambah Program Baru
      </button>
    </div>

    <div
      v-if="feedback"
      class="flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium"
      :class="feedback.type === 'success' ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-red-200 bg-red-50 text-red-700'"
    >
      <CheckCircle2 v-if="feedback.type === 'success'" class="h-4 w-4 shrink-0" />
      <span>{{ feedback.text }}</span>
    </div>

    <!-- Editor Form -->
    <div v-if="draft" class="rounded-xl border border-[#068FED]/40 bg-white p-6 shadow-sm">
      <div class="flex items-center justify-between border-b hairline pb-4">
        <h4 class="text-base font-bold text-[#0B1829]">
          {{ editingIdx === -1 ? 'Program Baru' : `Edit Program: ${draft.title}` }}
        </h4>
        <button type="button" class="rounded p-1.5 text-slate-400 hover:bg-slate-100" @click="cancelEdit">
          <X class="h-4 w-4" />
        </button>
      </div>

      <form class="mt-5 space-y-5" @submit.prevent="commitDraft">
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div class="sm:col-span-2">
            <label class="mb-1 block text-xs font-semibold text-slate-700">Judul Program *</label>
            <input
              v-model="draft.title"
              type="text"
              required
              class="w-full rounded-lg border hairline px-3 py-2 text-sm focus:border-[#068FED] focus:outline-none"
              @blur="syncSlug"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Kode Singkat *</label>
            <input
              v-model="draft.code"
              type="text"
              required
              placeholder="CHN / CCN / CAN / SNA"
              class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm uppercase focus:border-[#068FED] focus:outline-none"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Slug URL *</label>
            <input
              v-model="draft.slug"
              type="text"
              required
              placeholder="hemodyalisis-nurse"
              class="w-full rounded-lg border hairline px-3 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Kategori</label>
            <select v-model="draft.category" class="w-full rounded-lg border hairline bg-white px-3 py-2 text-sm">
              <option v-for="c in TRAINING_CATEGORIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Investasi (IDR)</label>
            <input
              v-model.number="draft.price"
              type="number"
              min="0"
              step="100000"
              class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm tabular-nums"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Label Periode</label>
            <input
              v-model="draft.scheduleLabel"
              type="text"
              placeholder="01 – 31 Mei 2026"
              class="w-full rounded-lg border hairline px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Format</label>
            <select v-model="draft.format" class="w-full rounded-lg border hairline bg-white px-3 py-2 text-sm">
              <option value="Hybrid">Hybrid</option>
              <option value="Offline">Offline</option>
              <option value="Online">Online</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Mitra Klinis</label>
            <input v-model="draft.partner" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <AdminImageField v-model="draft.image" label="Gambar Program (Upload PNG/JPG/WebP)" />

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Singkat (Kartu Landing Page) *</label>
          <textarea v-model="draft.shortDescription" rows="2" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Deskripsi Lengkap (Halaman Detail) *</label>
          <textarea v-model="draft.fullDescription" rows="3" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>

        <!-- Benefits -->
        <div class="rounded-lg border hairline bg-[#FAFBFD] p-4">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-[#0B1829]">Keuntungan Peserta (Benefits)</label>
            <button type="button" class="text-xs font-semibold text-[#0374C4] hover:underline" @click="addBenefit">
              + Tambah Benefit
            </button>
          </div>
          <div class="mt-2.5 space-y-2">
            <div v-for="(_, bIdx) in draft.benefits" :key="bIdx" class="flex gap-2">
              <input v-model="draft.benefits[bIdx]" type="text" class="flex-1 rounded-md border hairline bg-white px-3 py-1.5 text-xs" />
              <button type="button" class="rounded border hairline bg-white px-2 text-red-600 hover:bg-red-50" @click="removeBenefit(bIdx)">
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- Syllabus Modules -->
        <div class="rounded-lg border hairline bg-[#FAFBFD] p-4">
          <div class="flex items-center justify-between">
            <label class="text-xs font-bold text-[#0B1829]">Silabus / Modul Kurikulum</label>
            <button type="button" class="text-xs font-semibold text-[#0374C4] hover:underline" @click="addModule">
              + Tambah Course Modul
            </button>
          </div>
          <div class="mt-3 space-y-4">
            <div v-for="(mod, mIdx) in draft.modules" :key="mIdx" class="rounded-lg border hairline bg-white p-4">
              <div class="flex items-center gap-2">
                <input
                  v-model="mod.title"
                  type="text"
                  placeholder="Course 1 – Judul Modul"
                  class="flex-1 rounded-md border hairline px-3 py-1.5 text-xs font-bold"
                />
                <button type="button" class="rounded border hairline p-1.5 text-red-600 hover:bg-red-50" @click="removeModule(mIdx)">
                  <Trash2 class="h-3.5 w-3.5" />
                </button>
              </div>
              <div class="mt-2.5 space-y-1.5 pl-3">
                <div v-for="(_, tIdx) in mod.topics" :key="tIdx" class="flex items-center gap-2">
                  <input
                    v-model="mod.topics[tIdx]"
                    type="text"
                    placeholder="Nama topik..."
                    class="flex-1 rounded border hairline px-2.5 py-1 text-xs"
                  />
                  <button type="button" class="text-slate-400 hover:text-red-600" @click="removeTopic(mIdx, tIdx)">
                    <X class="h-3.5 w-3.5" />
                  </button>
                </div>
                <button type="button" class="text-[11px] font-semibold text-[#0374C4] hover:underline" @click="addTopic(mIdx)">
                  + Tambah Topik
                </button>
              </div>
            </div>
          </div>
        </div>

        <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input v-model="draft.published" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
          Publikasikan program ini di website publik
        </label>

        <div class="flex justify-end gap-2 border-t hairline pt-4">
          <button type="button" class="btn-secondary !py-2 !px-4 !text-xs" @click="cancelEdit">Batal</button>
          <button type="submit" class="btn-primary !py-2 !px-5 !text-xs" :disabled="saving">
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Menyimpan...' : 'Simpan Program' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Programs List -->
    <div class="grid gap-4 md:grid-cols-2">
      <div
        v-for="(prog, idx) in list"
        :key="prog.slug"
        class="flex items-start gap-4 rounded-xl border hairline bg-white p-4"
      >
        <img :src="prog.image" :alt="prog.title" class="h-20 w-20 shrink-0 rounded-lg border hairline object-cover" />
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="rounded bg-[#EEF7FE] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0374C4]">{{ prog.code }}</span>
            <span v-if="prog.published === false" class="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">Draft</span>
            <span class="font-mono text-[11px] text-slate-400">{{ prog.modules.length }} Course</span>
          </div>
          <h4 class="mt-1 truncate text-sm font-bold text-[#0B1829]">{{ prog.title }}</h4>
          <p class="font-mono text-xs font-semibold text-[#0B1829]">{{ formatIdr(prog.price) }}</p>
          <p class="mt-0.5 truncate text-[11px] text-slate-500">/programs/{{ prog.slug }}</p>

          <div class="mt-3 flex items-center gap-1.5">
            <button type="button" class="rounded border hairline p-1 text-slate-500 hover:bg-slate-50" :disabled="idx === 0" @click="moveItem(idx, -1)">
              <ArrowUp class="h-3.5 w-3.5" />
            </button>
            <button type="button" class="rounded border hairline p-1 text-slate-500 hover:bg-slate-50" :disabled="idx === list.length - 1" @click="moveItem(idx, 1)">
              <ArrowDown class="h-3.5 w-3.5" />
            </button>
            <button type="button" class="btn-secondary !py-1 !px-2.5 !text-[11px]" @click="startEdit(idx)">
              <Edit3 class="h-3 w-3" />
              Edit
            </button>
            <button type="button" class="rounded border hairline p-1 text-red-600 hover:bg-red-50" @click="deleteItem(idx)">
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

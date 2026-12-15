<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, Edit3, Plus, Save, Trash2, X } from 'lucide-vue-next'
import type { NewsArticle } from '#shared/types/eduverse'
import { formatDateId, slugify } from '#shared/utils/calendar'

const props = defineProps<{
  articles: NewsArticle[]
}>()

const emit = defineEmits<{
  saved: []
}>()

const list = ref<NewsArticle[]>([])
const editingIdx = ref<number | null>(null)
const draft = ref<NewsArticle | null>(null)
const paragraphsText = ref('')
const saving = ref(false)
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

watch(
  () => props.articles,
  (val) => {
    list.value = structuredClone(val || [])
  },
  { immediate: true, deep: true },
)

function startAdd() {
  const today = new Date().toISOString().slice(0, 10)
  editingIdx.value = -1
  draft.value = {
    id: `news-${Date.now().toString(36)}`,
    slug: '',
    title: '',
    category: 'Eduverse and Company',
    date: today,
    dateLabel: formatDateId(today),
    image: '/images/news/news-akreditasi-a.webp',
    excerpt: '',
    paragraphs: [''],
    author: 'Tim Redaksi Eduverse Health',
    published: true,
  }
  paragraphsText.value = ''
}

function startEdit(idx: number) {
  editingIdx.value = idx
  const item = structuredClone(list.value[idx]!)
  draft.value = item
  paragraphsText.value = item.paragraphs.join('\n\n')
}

function syncSlug() {
  if (draft.value && !draft.value.slug && draft.value.title) {
    draft.value.slug = slugify(draft.value.title)
  }
}

function cancelEdit() {
  editingIdx.value = null
  draft.value = null
  paragraphsText.value = ''
}

async function persist(next: NewsArticle[], msg: string) {
  saving.value = true
  feedback.value = null
  try {
    await $fetch('/api/admin/content/news', {
      method: 'PUT',
      body: next,
    })
    feedback.value = { type: 'success', text: msg }
    emit('saved')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan berita.' }
  } finally {
    saving.value = false
  }
}

async function commitDraft() {
  if (!draft.value) return
  const item = structuredClone(draft.value)
  item.slug = (item.slug || slugify(item.title)).trim()
  item.dateLabel = item.dateLabel.trim() || formatDateId(item.date)
  item.paragraphs = paragraphsText.value
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
  if (item.paragraphs.length === 0) {
    item.paragraphs = [item.excerpt]
  }

  const next = structuredClone(list.value)
  if (editingIdx.value === -1) {
    next.unshift(item)
  } else if (editingIdx.value !== null) {
    next[editingIdx.value] = item
  }

  await persist(next, `Berita "${item.title}" berhasil dipublikasikan.`)
  if (feedback.value?.type === 'success') {
    list.value = next
    cancelEdit()
  }
}

async function deleteArticle(idx: number) {
  const item = list.value[idx]
  if (!item) return
  if (import.meta.client && !window.confirm(`Hapus berita "${item.title}"?`)) return
  const next = list.value.filter((_, i) => i !== idx)
  list.value = next
  await persist(next, `Berita "${item.title}" dihapus.`)
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border hairline bg-white p-5">
      <div>
        <h3 class="text-base font-bold text-[#0B1829]">Berita, Publikasi &amp; Artikel</h3>
        <p class="mt-0.5 text-xs text-slate-500">
          Kelola berita terbaru di Landing Page dan halaman `/news/[slug]` secara dinamis.
        </p>
      </div>
      <button type="button" class="btn-primary !py-2 !px-4 !text-xs" @click="startAdd">
        <Plus class="h-4 w-4" />
        Tulis Berita Baru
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

    <!-- Article Editor -->
    <div v-if="draft" class="rounded-xl border border-[#068FED]/40 bg-white p-6 shadow-sm">
      <div class="flex items-center justify-between border-b hairline pb-4">
        <h4 class="text-base font-bold text-[#0B1829]">
          {{ editingIdx === -1 ? 'Tulis Artikel Baru' : 'Edit Artikel' }}
        </h4>
        <button type="button" class="rounded p-1.5 text-slate-400 hover:bg-slate-100" @click="cancelEdit">
          <X class="h-4 w-4" />
        </button>
      </div>

      <form class="mt-5 space-y-4" @submit.prevent="commitDraft">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="mb-1 block text-xs font-semibold text-slate-700">Judul Berita *</label>
            <input
              v-model="draft.title"
              type="text"
              required
              class="w-full rounded-lg border hairline px-3 py-2 text-sm focus:border-[#068FED] focus:outline-none"
              @blur="syncSlug"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Slug URL *</label>
            <input v-model="draft.slug" type="text" required class="w-full rounded-lg border hairline px-3 py-2 font-mono text-xs" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Kategori</label>
            <input
              v-model="draft.category"
              type="text"
              placeholder="Eduverse and Company / Marketing and Innovation"
              class="w-full rounded-lg border hairline px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Tanggal (YYYY-MM-DD)</label>
            <input
              v-model="draft.date"
              type="date"
              class="w-full rounded-lg border hairline px-3 py-2 font-mono text-sm"
              @change="draft.dateLabel = formatDateId(draft.date)"
            />
          </div>
          <div>
            <label class="mb-1 block text-xs font-semibold text-slate-700">Penulis</label>
            <input v-model="draft.author" type="text" class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
          </div>
        </div>

        <AdminImageField v-model="draft.image" label="Gambar Sampul Berita" />

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">Ringkasan (Excerpt) *</label>
          <textarea v-model="draft.excerpt" rows="2" required class="w-full rounded-lg border hairline px-3 py-2 text-sm" />
        </div>

        <div>
          <label class="mb-1 block text-xs font-semibold text-slate-700">
            Isi Artikel Lengkap (pisahkan antar paragraf dengan baris kosong) *
          </label>
          <textarea
            v-model="paragraphsText"
            rows="8"
            required
            placeholder="YOGYAKARTA – Paragraf pertama...&#10;&#10;Paragraf kedua..."
            class="w-full rounded-lg border hairline px-3 py-2 text-sm leading-relaxed"
          />
        </div>

        <label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input v-model="draft.published" type="checkbox" class="h-4 w-4 rounded accent-[#068FED]" />
          Tampilkan di halaman publik
        </label>

        <div class="flex justify-end gap-2 border-t hairline pt-4">
          <button type="button" class="btn-secondary !py-2 !px-4 !text-xs" @click="cancelEdit">Batal</button>
          <button type="submit" class="btn-primary !py-2 !px-5 !text-xs" :disabled="saving">
            <Save class="h-3.5 w-3.5" />
            {{ saving ? 'Menyimpan...' : 'Simpan Berita' }}
          </button>
        </div>
      </form>
    </div>

    <!-- News Cards -->
    <div class="divide-y divide-slate-900/8 overflow-hidden rounded-xl border hairline bg-white">
      <div
        v-for="(article, idx) in list"
        :key="article.slug"
        class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
      >
        <img :src="article.image" :alt="article.title" class="h-20 w-32 shrink-0 rounded-lg border hairline object-cover" />
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2 font-mono text-[10px]">
            <span class="rounded bg-[#EEF7FE] px-2 py-0.5 font-semibold text-[#0374C4]">{{ article.category }}</span>
            <span class="text-slate-400">{{ article.dateLabel }}</span>
            <span v-if="article.published === false" class="rounded bg-slate-200 px-1.5 py-0.5 text-slate-600">Draft</span>
          </div>
          <h4 class="mt-1 text-sm font-bold text-[#0B1829]">{{ article.title }}</h4>
          <p class="mt-0.5 line-clamp-1 text-xs text-slate-500">{{ article.excerpt }}</p>
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <button type="button" class="btn-secondary !py-1.5 !px-3 !text-xs" @click="startEdit(idx)">
            <Edit3 class="h-3.5 w-3.5" />
            Edit
          </button>
          <button type="button" class="rounded-md border hairline p-1.5 text-red-600 hover:bg-red-50" @click="deleteArticle(idx)">
            <Trash2 class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

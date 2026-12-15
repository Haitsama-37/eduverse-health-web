<script setup lang="ts">
import { ref, watch } from 'vue'
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Save, Trash2 } from 'lucide-vue-next'
import type { BoardMember, FaqItem } from '#shared/types/eduverse'

const props = defineProps<{
  board: BoardMember[]
  faqs: FaqItem[]
}>()

const emit = defineEmits<{
  saved: []
}>()

const boardDraft = ref<BoardMember[]>(structuredClone(props.board || []))
const faqsDraft = ref<FaqItem[]>(structuredClone(props.faqs || []))
const savingSection = ref('')
const feedback = ref<{ type: 'success' | 'error'; text: string } | null>(null)

watch(() => props.board, v => { boardDraft.value = structuredClone(v || []) }, { deep: true })
watch(() => props.faqs, v => { faqsDraft.value = structuredClone(v || []) }, { deep: true })

function addBoardMember() {
  boardDraft.value.push({
    id: `board-${Date.now().toString(36)}`,
    name: '',
    role: 'Board of Advisors',
    institution: '',
    image: '/images/board/dr-akhmad-syaiful-fatah.webp',
  })
}

function moveBoard(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= boardDraft.value.length) return
  const tmp = boardDraft.value[idx]!
  boardDraft.value[idx] = boardDraft.value[target]!
  boardDraft.value[target] = tmp
}

function addFaq() {
  faqsDraft.value.push({
    id: `faq-${Date.now().toString(36)}`,
    question: '',
    answer: '',
  })
}

function moveFaq(idx: number, dir: -1 | 1) {
  const target = idx + dir
  if (target < 0 || target >= faqsDraft.value.length) return
  const tmp = faqsDraft.value[idx]!
  faqsDraft.value[idx] = faqsDraft.value[target]!
  faqsDraft.value[target] = tmp
}

async function saveBoard() {
  savingSection.value = 'board'
  feedback.value = null
  try {
    const clean = boardDraft.value.filter(m => m.name.trim() && m.role.trim())
    await $fetch('/api/admin/content/board', { method: 'PUT', body: clean })
    feedback.value = { type: 'success', text: 'Data Dewan Pimpinan (Our Board) berhasil disimpan.' }
    emit('saved')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan data Dewan Pimpinan.' }
  } finally {
    savingSection.value = ''
  }
}

async function saveFaqs() {
  savingSection.value = 'faqs'
  feedback.value = null
  try {
    const clean = faqsDraft.value.filter(f => f.question.trim() && f.answer.trim())
    await $fetch('/api/admin/content/faqs', { method: 'PUT', body: clean })
    feedback.value = { type: 'success', text: 'Daftar FAQ berhasil disimpan dan diperbarui di Landing Page.' }
    emit('saved')
  } catch (err: any) {
    feedback.value = { type: 'error', text: err?.data?.statusMessage || 'Gagal menyimpan FAQ.' }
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

    <!-- BOARD MEMBERS -->
    <form class="rounded-xl border hairline bg-white p-6 space-y-4" @submit.prevent="saveBoard">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">Our Board</span>
          <h3 class="text-base font-bold text-[#0B1829]">Dewan Pimpinan &amp; Penasihat ({{ boardDraft.length }})</h3>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-secondary !py-1.5 !px-3 !text-xs" @click="addBoardMember">
            <Plus class="h-3.5 w-3.5" />
            Tambah Anggota
          </button>
          <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'board'">
            <Save class="h-3.5 w-3.5" />
            {{ savingSection === 'board' ? 'Menyimpan...' : 'Simpan Board' }}
          </button>
        </div>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <div v-for="(member, idx) in boardDraft" :key="member.id || idx" class="rounded-xl border hairline bg-[#FAFBFD] p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="font-mono text-[10px] font-bold uppercase text-slate-400">Anggota #{{ idx + 1 }}</span>
            <div class="flex items-center gap-1">
              <button type="button" class="rounded border hairline bg-white p-1 text-slate-500" :disabled="idx === 0" @click="moveBoard(idx, -1)">
                <ArrowUp class="h-3.5 w-3.5" />
              </button>
              <button type="button" class="rounded border hairline bg-white p-1 text-slate-500" :disabled="idx === boardDraft.length - 1" @click="moveBoard(idx, 1)">
                <ArrowDown class="h-3.5 w-3.5" />
              </button>
              <button type="button" class="rounded border hairline bg-white p-1 text-red-600 hover:bg-red-50" @click="boardDraft.splice(idx, 1)">
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] font-semibold text-slate-600">Nama Lengkap *</label>
              <input v-model="member.name" type="text" required class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs font-semibold" />
            </div>
            <div>
              <label class="mb-1 block text-[11px] font-semibold text-slate-600">Peran / Jabatan *</label>
              <input v-model="member.role" type="text" required class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs" />
            </div>
            <div class="sm:col-span-2">
              <label class="mb-1 block text-[11px] font-semibold text-slate-600">Institusi / Afiliasi *</label>
              <input v-model="member.institution" type="text" required class="w-full rounded-lg border hairline bg-white px-3 py-1.5 text-xs" />
            </div>
          </div>

          <AdminImageField v-model="member.image" label="Foto Potret" />
        </div>
      </div>
    </form>

    <!-- FAQs -->
    <form class="rounded-xl border hairline bg-white p-6 space-y-4" @submit.prevent="saveFaqs">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b hairline pb-3">
        <div>
          <span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0374C4]">FAQ</span>
          <h3 class="text-base font-bold text-[#0B1829]">Frequently Asked Questions ({{ faqsDraft.length }})</h3>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-secondary !py-1.5 !px-3 !text-xs" @click="addFaq">
            <Plus class="h-3.5 w-3.5" />
            Tambah FAQ
          </button>
          <button type="submit" class="btn-primary !py-1.5 !px-4 !text-xs" :disabled="savingSection === 'faqs'">
            <Save class="h-3.5 w-3.5" />
            {{ savingSection === 'faqs' ? 'Menyimpan...' : 'Simpan FAQ' }}
          </button>
        </div>
      </div>

      <div class="space-y-3">
        <div v-for="(faq, idx) in faqsDraft" :key="faq.id || idx" class="rounded-xl border hairline bg-[#FAFBFD] p-4 space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[10px] font-bold uppercase text-slate-400">Pertanyaan #{{ idx + 1 }}</span>
            <div class="flex items-center gap-1">
              <button type="button" class="rounded border hairline bg-white p-1 text-slate-500" :disabled="idx === 0" @click="moveFaq(idx, -1)">
                <ArrowUp class="h-3.5 w-3.5" />
              </button>
              <button type="button" class="rounded border hairline bg-white p-1 text-slate-500" :disabled="idx === faqsDraft.length - 1" @click="moveFaq(idx, 1)">
                <ArrowDown class="h-3.5 w-3.5" />
              </button>
              <button type="button" class="rounded border hairline bg-white p-1 text-red-600 hover:bg-red-50" @click="faqsDraft.splice(idx, 1)">
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <input
            v-model="faq.question"
            type="text"
            required
            placeholder="Pertanyaan..."
            class="w-full rounded-lg border hairline bg-white px-3 py-2 text-xs font-bold"
          />
          <textarea
            v-model="faq.answer"
            rows="2"
            required
            placeholder="Jawaban lengkap..."
            class="w-full rounded-lg border hairline bg-white px-3 py-2 text-xs leading-relaxed"
          />
        </div>
      </div>
    </form>
  </div>
</template>

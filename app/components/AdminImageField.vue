<script setup lang="ts">
import { ref } from 'vue'
import { Image as ImageIcon, Loader2, Upload } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    placeholder?: string
  }>(),
  {
    label: 'Gambar',
    placeholder: '/images/... atau upload file PNG/JPG/WebP',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const uploading = ref(false)
const uploadError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

function triggerPicker() {
  fileInput.value?.click()
}

async function handleFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  uploadError.value = ''
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res = await $fetch<{ success: boolean; url: string }>('/api/admin/upload', {
      method: 'POST',
      body: fd,
    })
    emit('update:modelValue', res.url)
  } catch (err: any) {
    uploadError.value = err?.data?.statusMessage || err?.statusMessage || 'Gagal upload gambar.'
  } finally {
    uploading.value = false
    input.value = ''
  }
}
</script>

<template>
  <div>
    <label v-if="props.label" class="mb-1 block text-xs font-semibold text-slate-700">
      {{ props.label }}
    </label>
    <div class="flex items-center gap-3">
      <div class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border hairline bg-slate-50">
        <img
          v-if="props.modelValue"
          :src="props.modelValue"
          alt="Preview"
          class="h-full w-full object-contain"
        />
        <ImageIcon v-else class="h-5 w-5 text-slate-300" />
      </div>

      <input
        :value="props.modelValue"
        type="text"
        :placeholder="props.placeholder"
        class="min-w-0 flex-1 rounded-lg border hairline px-3 py-2 font-mono text-xs focus:border-[#068FED] focus:outline-none"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />

      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="hidden"
        @change="handleFileChange"
      />

      <button
        type="button"
        class="btn-secondary shrink-0 !py-2 !px-3 !text-xs"
        :disabled="uploading"
        @click="triggerPicker"
      >
        <Loader2 v-if="uploading" class="h-3.5 w-3.5 animate-spin" />
        <Upload v-else class="h-3.5 w-3.5" />
        {{ uploading ? 'Upload...' : 'Upload' }}
      </button>
    </div>
    <p v-if="uploadError" class="mt-1 text-[11px] font-medium text-red-600">{{ uploadError }}</p>
  </div>
</template>

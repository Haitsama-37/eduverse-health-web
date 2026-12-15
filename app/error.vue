<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{
  error: NuxtError
}>()

const handleClear = () => clearError({ redirect: '/' })
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-[#FAFBFD] px-4 text-center">
    <p class="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#0374C4]">
      Error {{ props.error?.statusCode || 404 }}
    </p>
    <h1 class="mt-3 text-3xl font-extrabold text-[#0B1829] sm:text-4xl">
      Halaman Tidak Ditemukan
    </h1>
    <p class="mt-3 max-w-md text-sm text-slate-600">
      {{ props.error?.statusMessage || 'Halaman yang Anda cari mungkin telah dipindahkan atau tidak tersedia.' }}
    </p>
    <div class="mt-7 flex gap-3">
      <button type="button" class="btn-primary" @click="handleClear">Kembali ke Beranda</button>
      <NuxtLink to="/schedule" class="btn-secondary">Lihat Kalender Pelatihan</NuxtLink>
    </div>
  </div>
</template>

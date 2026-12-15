<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-vue-next'

definePageMeta({
  layout: false,
})

useSeoMeta({
  title: 'Admin Login — Eduverse Health Calendar Studio',
})

const form = reactive({
  email: 'admin@eduversehealth.id',
  password: '',
})

const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  errorMsg.value = ''
  loading.value = true
  try {
    await $fetch('/api/admin/auth/login', {
      method: 'POST',
      body: {
        email: form.email,
        password: form.password,
      },
    })
    await navigateTo('/admin')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.statusMessage || 'Gagal login. Periksa email & password.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F9] px-4 py-12">
    <div class="w-full max-w-md">
      <div class="mb-6 flex justify-center">
        <NuxtLink to="/">
          <img
            src="/images/brand/logo-eduverse.webp"
            alt="Eduverse Health"
            class="h-11 w-auto"
          />
        </NuxtLink>
      </div>

      <div class="overflow-hidden rounded-xl border hairline bg-white shadow-sm">
        <div class="border-b hairline bg-[#0B1829] px-6 py-5 text-white">
          <div class="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7CC4FA]">
            <ShieldCheck class="h-4 w-4" />
            Eduverse Calendar Studio
          </div>
          <h1 class="mt-1.5 text-xl font-bold">Masuk Admin Kalender</h1>
          <p class="mt-1 text-xs text-slate-300">
            Kelola jadwal event pelatihan dinamis, pendaftar, dan integrasi Google Calendar.
          </p>
        </div>

        <form class="space-y-4 p-6" @submit.prevent="handleLogin">
          <div
            v-if="errorMsg"
            class="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {{ errorMsg }}
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-slate-700">Email Admin</label>
            <input
              v-model="form.email"
              type="email"
              required
              autocomplete="username"
              class="w-full rounded-lg border hairline px-3.5 py-2.5 text-sm focus:border-[#068FED] focus:outline-none"
            />
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold text-slate-700">Password</label>
            <input
              v-model="form.password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="Masukkan password admin"
              class="w-full rounded-lg border hairline px-3.5 py-2.5 text-sm focus:border-[#068FED] focus:outline-none"
            />
          </div>

          <button type="submit" class="btn-primary w-full !py-2.5" :disabled="loading">
            <Lock class="h-4 w-4" />
            {{ loading ? 'Memverifikasi...' : 'Masuk ke Dashboard Admin' }}
          </button>

          <div class="rounded-lg border hairline bg-[#FAFBFD] p-3.5 text-[11px] text-slate-500">
            <p class="font-semibold text-slate-700">Kredensial default (development):</p>
            <p class="mt-1 font-mono">Email: admin@eduversehealth.id</p>
            <p class="font-mono">Pass : Eduverse2026!</p>
            <p class="mt-1 text-[10px] text-slate-400">
              Ubah melalui <code class="font-mono">.env</code> (<code class="font-mono">NUXT_ADMIN_EMAIL</code> &amp; <code class="font-mono">NUXT_ADMIN_PASSWORD</code>) sebelum produksi.
            </p>
          </div>
        </form>
      </div>

      <div class="mt-5 text-center">
        <NuxtLink
          to="/"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0374C4]"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          Kembali ke Landing Page
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

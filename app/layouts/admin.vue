<script setup lang="ts">
import { Calendar, ExternalLink, LogOut } from 'lucide-vue-next'

const { data: auth } = await useFetch('/api/admin/auth/me', { key: 'admin-layout-auth' })

async function logout() {
  await $fetch('/api/admin/auth/logout', { method: 'POST' })
  await navigateTo('/admin/login')
}
</script>

<template>
  <div class="min-h-screen bg-[#F4F6F9] text-[#0B1829]">
    <header class="sticky top-0 z-30 border-b border-slate-800 bg-[#0B1829] text-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div class="flex items-center gap-4">
          <NuxtLink to="/admin" class="flex items-center gap-3">
            <img
              src="/images/brand/logo-variant-1.webp"
              alt="Eduverse Health Admin"
              class="h-8 w-auto"
            />
          </NuxtLink>
          <span class="hidden rounded border border-white/15 bg-white/8 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7CC4FA] sm:inline-block">
            Calendar Studio Admin
          </span>
        </div>

        <div class="flex items-center gap-2 sm:gap-3">
          <NuxtLink
            to="/schedule"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#7CC4FA] hover:text-white"
          >
            <Calendar class="h-3.5 w-3.5 text-[#7CC4FA]" />
            <span class="hidden sm:inline">Kalender Publik</span>
          </NuxtLink>
          <NuxtLink
            to="/"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#7CC4FA] hover:text-white"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Website</span>
          </NuxtLink>

          <div v-if="auth?.email" class="hidden border-l border-white/15 pl-3 font-mono text-[11px] text-slate-300 md:block">
            {{ auth.email }}
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500/80"
            @click="logout"
          >
            <LogOut class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <slot />
    </main>
  </div>
</template>

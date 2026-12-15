<script setup lang="ts">
import { computed } from 'vue'
import { Calendar, RefreshCw } from 'lucide-vue-next'
import type { TrainingEvent } from '#shared/types/eduverse'

useSeoMeta({
  title: 'Schedule & Kalender Pelatihan Dinamis — Eduverse Health',
  description:
    'Jadwal resmi pelatihan, sertifikasi, workshop, hospital academy, dan continuing education Eduverse Health yang terhubung dengan Google Calendar.',
})

const route = useRoute()
const { data: eventsRes, pending, refresh } = await useFetch('/api/events', { key: 'schedule-page-events' })

const events = computed<TrainingEvent[]>(() => eventsRes.value?.events || [])
const initialCategory = computed(() => (typeof route.query.category === 'string' ? route.query.category : 'all'))
const initialEventSlug = computed(() => (typeof route.query.event === 'string' ? route.query.event : ''))
const initialView = computed<'calendar' | 'matrix' | 'agenda'>(() => {
  const v = route.query.view
  if (v === 'matrix' || v === 'agenda' || v === 'calendar') return v
  return 'calendar'
})

// Redirect legacy /schedule?event=<slug> directly to the dedicated event micro-landing page
if (initialEventSlug.value && events.value.length) {
  const legacyMatch = events.value.find(
    e => e.slug === initialEventSlug.value || e.id === initialEventSlug.value,
  )
  if (legacyMatch) {
    await navigateTo(`/events/${legacyMatch.slug}`, { replace: true })
  }
}
</script>

<template>
  <div>
    <!-- Header Band -->
    <section class="border-b hairline bg-white">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div class="max-w-3xl">
            <span class="eyebrow">Schedule &amp; Training Calendar</span>
            <h1 class="mt-3 text-3xl font-bold tracking-[-0.02em] text-[#232323] sm:text-4xl">
              Kalender Pelatihan
              <span class="text-[#068FED]">Eduverse Health</span>
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Here is the live schedule for Eduverse Health Programs — pilih tampilan Kalender Bulanan, Matriks Tahunan (Jan–Des), atau Daftar Agenda. Terhubung langsung dengan data kegiatan resmi SIAKPEL Kemenkes &amp; Google Calendar.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <NuxtLink
              to="/cek-pendaftaran"
              class="btn-secondary !py-2 !px-3.5 !text-xs"
            >
              Cek Status Pendaftaran
            </NuxtLink>
            <button
              type="button"
              class="btn-secondary !py-2 !px-3.5 !text-xs"
              :disabled="pending"
              @click="refresh()"
            >
              <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': pending }" />
              Refresh Jadwal
            </button>
          </div>
        </div>

        <!-- Quick Stats -->
        <div class="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div class="rounded-lg border hairline bg-[#FAFBFD] p-3.5">
            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Total Kegiatan Resmi</p>
            <p class="mt-1 font-mono text-xl font-bold tabular-nums text-[#0B1829]">{{ events.length }}</p>
          </div>
          <div class="rounded-lg border hairline bg-[#FAFBFD] p-3.5">
            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Terjadwal (Mendatang)</p>
            <p class="mt-1 font-mono text-xl font-bold tabular-nums text-[#0374C4]">
              {{ events.filter(e => e.status === 'scheduled' || e.status === 'in-progress').length }}
            </p>
          </div>
          <div class="rounded-lg border hairline bg-[#FAFBFD] p-3.5">
            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Sudah Terlaksana</p>
            <p class="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
              {{ events.filter(e => e.status === 'completed').length }}
            </p>
          </div>
          <div class="rounded-lg border hairline bg-[#FAFBFD] p-3.5">
            <p class="font-mono text-[10px] uppercase tracking-wider text-slate-400">Integrasi Kalender</p>
            <p class="mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-teal-700">
              <Calendar class="h-3.5 w-3.5" />
              SIAKPEL &amp; Google Cal
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Calendar Body -->
    <section class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      <TrainingCalendar
        :events="events"
        :initial-category="initialCategory"
        :initial-view="initialView"
        :initial-event-slug="initialEventSlug"
        :google-connected="eventsRes?.googleSync?.connected"
      />
    </section>
  </div>
</template>

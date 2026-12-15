<script setup lang="ts">
import { computed, ref } from 'vue'
import { Calendar, Check, Copy, Download, ExternalLink, X } from 'lucide-vue-next'
import { buildGoogleCalendarSubscribeUrl } from '#shared/utils/calendar'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const config = useRuntimeConfig()
const copied = ref(false)

const feedUrl = computed(() => {
  if (import.meta.client) {
    return `${window.location.origin}/api/calendar/events.ics`
  }
  return `${(config.public.siteUrl || 'https://eduversehealth.id').replace(/\/$/, '')}/api/calendar/events.ics`
})

const googleSubscribeUrl = computed(() => buildGoogleCalendarSubscribeUrl(feedUrl.value))

async function copyFeedUrl() {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(feedUrl.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="props.open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      @click.self="emit('close')"
    >
      <div class="w-full max-w-lg rounded-xl border hairline bg-white shadow-2xl">
        <div class="flex items-start justify-between border-b hairline px-6 py-4">
          <div>
            <p class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0374C4]">
              Google Calendar & iCal Feed
            </p>
            <h3 class="mt-1 text-lg font-bold text-[#0B1829]">
              Hubungkan Jadwal Eduverse ke Google Calendar
            </h3>
          </div>
          <button
            type="button"
            class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup"
            @click="emit('close')"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <div class="space-y-5 p-6">
          <p class="text-sm leading-relaxed text-slate-600">
            Langganan feed kalender ini agar setiap jadwal pelatihan, workshop, dan sertifikasi baru dari Admin Eduverse Health
            otomatis muncul di Google Calendar, Apple Calendar, atau Outlook Anda.
          </p>

          <!-- Direct Actions -->
          <div class="grid gap-2.5 sm:grid-cols-2">
            <a
              :href="googleSubscribeUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-primary !text-xs"
            >
              <Calendar class="h-4 w-4" />
              Subscribe di Google Calendar
              <ExternalLink class="h-3.5 w-3.5" />
            </a>
            <a
              :href="feedUrl"
              download="eduverse-health-training-calendar.ics"
              class="btn-secondary !text-xs"
            >
              <Download class="h-4 w-4 text-[#068FED]" />
              Download Semua (.ics)
            </a>
          </div>

          <!-- Copyable URL -->
          <div>
            <label class="mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              URL Feed iCalendar (RFC 5545)
            </label>
            <div class="flex items-center gap-2">
              <input
                :value="feedUrl"
                readonly
                class="w-full rounded-lg border hairline bg-[#FAFBFD] px-3 py-2 font-mono text-xs text-slate-700 focus:outline-none"
              />
              <button
                type="button"
                class="btn-secondary shrink-0 !py-2 !px-3 !text-xs"
                @click="copyFeedUrl"
              >
                <Check v-if="copied" class="h-4 w-4 text-teal-600" />
                <Copy v-else class="h-4 w-4" />
                {{ copied ? 'Tersalin' : 'Salin' }}
              </button>
            </div>
          </div>

          <!-- Instructions -->
          <div class="rounded-lg border hairline bg-[#FAFBFD] p-4 text-xs text-slate-600">
            <p class="font-semibold text-[#0B1829]">Cara tambah manual di Google Calendar (Desktop):</p>
            <ol class="mt-2 list-decimal space-y-1 pl-4">
              <li>Buka <strong>calendar.google.com</strong> di browser Anda.</li>
              <li>Di sidebar kiri pada bagian <strong>Other calendars</strong>, klik ikon <strong>+</strong> lalu pilih <strong>From URL</strong>.</li>
              <li>Tempel URL feed di atas lalu klik <strong>Add calendar</strong>.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

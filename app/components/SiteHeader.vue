<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  ArrowUpRight,
  Calendar,
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-vue-next'

const route = useRoute()
const mobileOpen = ref(false)
const mobileCertOpen = ref(false)
const certDropdownOpen = ref(false)
const searchOpen = ref(false)
const searchQuery = ref('')

const { content } = useSiteContent()
const { totalCount: cartCount, openCart } = useCart()
const { data: eventsData } = await useFetch('/api/events', { key: 'header-events-search' })

watch(() => route.fullPath, () => {
  mobileOpen.value = false
  certDropdownOpen.value = false
  searchOpen.value = false
})

const searchResults = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (q.length < 2) return { programs: [], events: [], news: [] }
  return {
    programs: content.value.programs.filter(p =>
      `${p.title} ${p.shortDescription} ${p.category}`.toLowerCase().includes(q),
    ),
    events: (eventsData.value?.events || [])
      .filter(e => `${e.title} ${e.category} ${e.partner} ${e.location}`.toLowerCase().includes(q))
      .slice(0, 5),
    news: content.value.news.filter(n => `${n.title} ${n.excerpt}`.toLowerCase().includes(q)),
  }
})

const hasSearchResults = computed(
  () =>
    searchResults.value.programs.length > 0 ||
    searchResults.value.events.length > 0 ||
    searchResults.value.news.length > 0,
)

function isActive(path: string, category?: string) {
  if (category) {
    return route.path === '/schedule' && route.query.category === category
  }
  if (path === '/schedule') return route.path === '/schedule' && !route.query.category
  return route.path.startsWith(path)
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
      <!-- Brand Logo (Matches original left position) -->
      <NuxtLink to="/" class="shrink-0 focus:outline-none" :aria-label="`${content.siteInfo.brandName} Home`">
        <img
          :src="content.siteInfo.logoLight"
          :alt="content.siteInfo.fullTitle"
          class="h-9 w-auto sm:h-10"
          width="160"
          height="50"
        />
      </NuxtLink>

      <!-- Exact 7 Navigation Links matching https://eduversehealth.id/ -->
      <nav class="hidden items-center gap-1 xl:gap-2 lg:flex" aria-label="Main Navigation">
        <NuxtLink
          to="/schedule?category=Training"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/schedule', 'Training') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Training
        </NuxtLink>

        <!-- Certification Dropdown (Matches original dropdown with 4 programs) -->
        <div
          class="relative"
          @mouseenter="certDropdownOpen = true"
          @mouseleave="certDropdownOpen = false"
        >
          <NuxtLink
            to="/programs"
            class="inline-flex items-center gap-1 rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
            :class="isActive('/programs') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
          >
            Certification
            <ChevronDown
              class="h-3.5 w-3.5 transition-transform duration-200"
              :class="{ 'rotate-180': certDropdownOpen }"
            />
          </NuxtLink>

          <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 translate-y-1"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-1"
          >
            <div v-if="certDropdownOpen" class="absolute left-0 top-full w-72 pt-2">
              <div class="overflow-hidden rounded-lg border border-slate-200 bg-white py-2 shadow-lg shadow-slate-900/8">
                <NuxtLink
                  v-for="prog in content.programs"
                  :key="prog.slug"
                  :to="`/programs/${prog.slug}`"
                  class="group flex items-center justify-between px-4 py-2.5 text-[13px] font-medium text-[#232323] transition-colors hover:bg-[#F0F9F9] hover:text-[#068FED]"
                >
                  <span>{{ prog.title }}</span>
                  <ArrowUpRight class="h-3.5 w-3.5 text-slate-400 group-hover:text-[#068FED]" />
                </NuxtLink>
                <div class="mt-1 border-t border-slate-100 pt-1">
                  <NuxtLink
                    to="/programs"
                    class="block px-4 py-2 font-heading text-xs font-semibold text-[#068FED] hover:bg-[#F0F9F9]"
                  >
                    Lihat Semua Program →
                  </NuxtLink>
                </div>
              </div>
            </div>
          </Transition>
        </div>

        <NuxtLink
          to="/schedule?category=Workshop"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/schedule', 'Workshop') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Workshop
        </NuxtLink>

        <NuxtLink
          to="/schedule?category=Continuing%20Education"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/schedule', 'Continuing Education') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Continuing Education
        </NuxtLink>

        <NuxtLink
          to="/schedule?category=Hospital%20Academy"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/schedule', 'Hospital Academy') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Hospital Academy
        </NuxtLink>

        <NuxtLink
          to="/about-us"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/about-us') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Organization
        </NuxtLink>

        <NuxtLink
          to="/schedule"
          class="rounded-md px-2.5 py-2 font-heading text-[13px] font-medium transition-colors"
          :class="isActive('/schedule') ? 'text-[#068FED]' : 'text-[#232323] hover:text-[#068FED]'"
        >
          Schedule
        </NuxtLink>
      </nav>

      <!-- Right Icons (Exact Search + Shopping Cart Badge matching original eduversehealth.id — NO admin link in public navbar!) -->
      <div class="hidden items-center gap-1.5 lg:flex">
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#232323] transition-colors hover:bg-slate-100 hover:text-[#068FED]"
          aria-label="Cari program atau jadwal"
          @click="searchOpen = !searchOpen"
        >
          <Search class="h-4 w-4" />
        </button>

        <button
          type="button"
          class="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-[#232323] transition-colors hover:bg-slate-100 hover:text-[#068FED]"
          aria-label="Buka keranjang program"
          @click="openCart"
        >
          <ShoppingBag class="h-[18px] w-[18px]" />
          <span class="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#068FED] px-1 font-heading text-[10px] font-bold leading-none text-white tabular-nums">
            {{ cartCount }}
          </span>
        </button>
      </div>

      <!-- Mobile Buttons -->
      <div class="flex items-center gap-1.5 lg:hidden">
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-[#232323]"
          aria-label="Cari"
          @click="searchOpen = !searchOpen; mobileOpen = false"
        >
          <Search class="h-4 w-4" />
        </button>
        <button
          type="button"
          class="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-[#232323]"
          aria-label="Keranjang"
          @click="openCart; mobileOpen = false; searchOpen = false"
        >
          <ShoppingBag class="h-4 w-4" />
          <span class="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#068FED] px-1 font-heading text-[10px] font-bold leading-none text-white tabular-nums">
            {{ cartCount }}
          </span>
        </button>
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-[#232323]"
          :aria-label="mobileOpen ? 'Tutup menu' : 'Buka menu'"
          @click="mobileOpen = !mobileOpen; searchOpen = false"
        >
          <X v-if="mobileOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <!-- Instant Search Panel -->
    <div v-if="searchOpen" class="border-t border-slate-200 bg-[#FAFBFD]">
      <div class="mx-auto max-w-4xl px-4 py-4 sm:px-6">
        <div class="relative">
          <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="What are you looking for? (BTCLS, Dialisis, Cathlab, Workshop...)"
            class="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-[#232323] placeholder:text-slate-400 focus:border-[#068FED] focus:outline-none"
            autofocus
          />
          <button
            type="button"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            @click="searchOpen = false"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div v-if="searchQuery.trim().length >= 2" class="mt-3 rounded-lg border border-slate-200 bg-white p-3">
          <div v-if="!hasSearchResults" class="py-4 text-center text-sm text-slate-500">
            Tidak ada hasil untuk "{{ searchQuery }}".
          </div>
          <div v-else class="grid gap-4 sm:grid-cols-2">
            <div v-if="searchResults.programs.length">
              <p class="mb-2 font-heading text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Certification Programs
              </p>
              <ul class="space-y-1">
                <li v-for="p in searchResults.programs" :key="p.slug">
                  <NuxtLink
                    :to="`/programs/${p.slug}`"
                    class="block rounded-md px-2 py-1.5 text-sm font-medium text-[#232323] hover:bg-[#F0F9F9] hover:text-[#068FED]"
                  >
                    {{ p.title }}
                  </NuxtLink>
                </li>
              </ul>
            </div>
            <div v-if="searchResults.events.length">
              <p class="mb-2 font-heading text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                Jadwal Pelatihan
              </p>
              <ul class="space-y-1">
                <li v-for="e in searchResults.events" :key="e.id">
                  <NuxtLink
                    :to="`/events/${e.slug}`"
                    class="block rounded-md px-2 py-1.5 text-sm text-[#54595F] hover:bg-[#F0F9F9] hover:text-[#068FED]"
                  >
                    <span class="font-medium text-[#232323]">{{ e.title }}</span>
                    <span class="ml-2 text-[11px] text-slate-400">{{ e.startDate }}</span>
                  </NuxtLink>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    <div v-if="mobileOpen" class="border-t border-slate-200 bg-white lg:hidden">
      <div class="space-y-1 px-4 py-4">
        <NuxtLink to="/schedule?category=Training" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          Training
        </NuxtLink>

        <button
          type="button"
          class="flex w-full items-center justify-between rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]"
          @click="mobileCertOpen = !mobileCertOpen"
        >
          Certification
          <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': mobileCertOpen }" />
        </button>
        <div v-if="mobileCertOpen" class="ml-3 space-y-1 border-l-2 border-[#068FED]/30 pl-3 pb-1">
          <NuxtLink
            v-for="prog in content.programs"
            :key="prog.slug"
            :to="`/programs/${prog.slug}`"
            class="block rounded-md px-2.5 py-2 text-sm text-[#54595F] hover:bg-[#F0F9F9] hover:text-[#068FED]"
          >
            {{ prog.title }}
          </NuxtLink>
          <NuxtLink to="/programs" class="block rounded-md px-2.5 py-2 font-heading text-sm font-semibold text-[#068FED]">
            Semua Sertifikasi
          </NuxtLink>
        </div>

        <NuxtLink to="/schedule?category=Workshop" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          Workshop
        </NuxtLink>
        <NuxtLink to="/schedule?category=Continuing%20Education" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          Continuing Education
        </NuxtLink>
        <NuxtLink to="/schedule?category=Hospital%20Academy" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          Hospital Academy
        </NuxtLink>
        <NuxtLink to="/about-us" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          Organization
        </NuxtLink>
        <NuxtLink to="/schedule" class="flex items-center gap-2 rounded-lg bg-[#EEF7FE] px-3 py-2.5 font-heading text-sm font-semibold text-[#068FED]">
          <Calendar class="h-4 w-4" />
          Schedule
        </NuxtLink>
        <NuxtLink to="/news" class="block rounded-lg px-3 py-2.5 font-heading text-sm font-medium text-[#232323] hover:bg-[#F0F9F9]">
          News
        </NuxtLink>
      </div>
    </div>
  </header>
</template>

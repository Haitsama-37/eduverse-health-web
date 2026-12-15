<script setup lang="ts">
import { Mail, MapPin, Phone, Instagram, Calendar } from 'lucide-vue-next'

const { content, phoneHref } = useSiteContent()
</script>

<template>
  <!-- Clean White 4-Column Footer Matching Original https://eduversehealth.id/ -->
  <footer class="border-t border-slate-200 bg-white text-[#54595F]">
    <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
      <div class="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
        <!-- Col 1: Logo & About -->
        <div class="lg:col-span-3">
          <NuxtLink to="/">
            <img
              :src="content.siteInfo.logoLight"
              :alt="content.siteInfo.fullTitle"
              class="h-10 w-auto"
              width="160"
              height="50"
              loading="lazy"
            />
          </NuxtLink>
          <p class="mt-5 text-sm leading-relaxed text-[#767D86]">
            {{ content.siteInfo.footerDesc }}
          </p>
          <div class="mt-4 rounded-md border border-slate-200 bg-[#FAFBFD] px-3 py-2 text-[11px]">
            <p class="font-heading font-semibold text-[#232323]">{{ content.siteInfo.accreditationLabel }}</p>
            <p class="text-[#767D86]">No. {{ content.siteInfo.accreditationNumber }}</p>
          </div>
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <a
              v-if="content.siteInfo.instagram"
              :href="content.siteInfo.instagram"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#232323] transition-colors hover:border-[#068FED] hover:text-[#068FED]"
            >
              <Instagram class="h-3.5 w-3.5 text-[#068FED]" />
              {{ content.siteInfo.instagramHandle }}
            </a>
          </div>
        </div>

        <!-- Col 2: Find Programs -->
        <div class="lg:col-span-3">
          <h3 class="font-heading text-sm font-semibold text-[#232323]">
            Find Programs
          </h3>
          <ul class="mt-4 space-y-2.5 text-sm text-[#767D86]">
            <li>
              <NuxtLink to="/programs" class="transition-colors hover:text-[#068FED]">Certification</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/schedule?category=Continuing%20Education" class="transition-colors hover:text-[#068FED]">
                Continuing Education
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/schedule?category=Hospital%20Academy" class="transition-colors hover:text-[#068FED]">
                Hospital Academy
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/schedule?category=Training" class="transition-colors hover:text-[#068FED]">
                Training
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/schedule?category=Workshop" class="transition-colors hover:text-[#068FED]">
                Workshop
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Col 3: News & Schedule -->
        <div class="lg:col-span-3">
          <h3 class="font-heading text-sm font-semibold text-[#232323]">
            News &amp; Informasi
          </h3>
          <ul class="mt-4 space-y-2.5 text-sm text-[#767D86]">
            <li>
              <NuxtLink to="/news" class="transition-colors hover:text-[#068FED]">Eduverse and Company</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/news" class="transition-colors hover:text-[#068FED]">Marketing and Innovation</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/about-us" class="transition-colors hover:text-[#068FED]">About {{ content.siteInfo.brandName }}</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/schedule" class="inline-flex items-center gap-1.5 transition-colors hover:text-[#068FED]">
                <Calendar class="h-3.5 w-3.5 text-[#068FED]" />
                Schedule &amp; Kalender
              </NuxtLink>
            </li>
            <li>
              <NuxtLink to="/cek-pendaftaran" class="transition-colors hover:text-[#068FED]">
                Cek Status Pendaftaran
              </NuxtLink>
            </li>
            <li>
              <a href="/api/calendar/events.ics" class="transition-colors hover:text-[#068FED]">
                Subscribe Google Calendar (.ics)
              </a>
            </li>
          </ul>
        </div>

        <!-- Col 4: Head Office & Payment Method -->
        <div class="lg:col-span-3">
          <h3 class="font-heading text-sm font-semibold text-[#232323]">
            Head Office
          </h3>
          <ul class="mt-4 space-y-3 text-sm text-[#767D86]">
            <li class="flex items-start gap-2.5">
              <MapPin class="mt-0.5 h-4 w-4 shrink-0 text-[#068FED]" />
              <span>{{ content.siteInfo.address }}</span>
            </li>
            <li class="flex items-center gap-2.5">
              <Phone class="h-4 w-4 shrink-0 text-[#068FED]" />
              <a :href="phoneHref" class="tabular-nums transition-colors hover:text-[#068FED]">
                {{ content.siteInfo.phoneDisplay }}
              </a>
            </li>
            <li class="flex items-center gap-2.5">
              <Mail class="h-4 w-4 shrink-0 text-[#068FED]" />
              <a :href="`mailto:${content.siteInfo.email}`" class="transition-colors hover:text-[#068FED]">
                {{ content.siteInfo.email }}
              </a>
            </li>
          </ul>

          <div v-if="content.paymentMethods.length" class="mt-6">
            <h4 class="font-heading text-xs font-semibold text-[#232323]">
              Payment Method
            </h4>
            <div class="mt-2.5 flex flex-wrap items-center gap-2">
              <div
                v-for="pm in content.paymentMethods"
                :key="pm.name"
                class="flex h-7 items-center justify-center rounded border border-slate-200 bg-white px-2 py-1"
                :title="pm.name"
              >
                <img
                  :src="pm.image"
                  :alt="pm.name"
                  class="max-h-4 w-auto object-contain"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-[#767D86] sm:flex-row sm:items-center">
        <div class="flex items-center gap-5">
          <NuxtLink to="/privacy-policy" class="transition-colors hover:text-[#068FED]">Privacy Policy</NuxtLink>
          <NuxtLink to="/terms-of-conditions" class="transition-colors hover:text-[#068FED]">Terms of Conditions</NuxtLink>
        </div>
        <p>
          © 2026 {{ content.siteInfo.brandName }} is Proudly Powered by
          <span class="font-medium text-[#232323]">{{ content.siteInfo.legalEntity }}</span>
        </p>
      </div>
    </div>
  </footer>
</template>

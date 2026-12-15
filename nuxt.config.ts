import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  runtimeConfig: {
    adminEmail: process.env.NUXT_ADMIN_EMAIL || 'admin@eduversehealth.id',
    adminPassword: process.env.NUXT_ADMIN_PASSWORD || 'Eduverse2026!',
    sessionSecret: process.env.NUXT_SESSION_SECRET || 'eduverse-health-local-dev-secret-change-in-production-2026',
    googleCalendarId: process.env.NUXT_GOOGLE_CALENDAR_ID || '',
    googleCalendarApiKey: process.env.NUXT_GOOGLE_CALENDAR_API_KEY || '',
    googleCalendarIcsUrl: process.env.NUXT_GOOGLE_CALENDAR_ICS_URL || '',
    googleSheetsId: process.env.NUXT_GOOGLE_SHEETS_ID || '1eWsXFAQti4oqSO468lQukIF_VK1MKCMNZpV3w8BaXQA',
    googleSheetsTab: process.env.NUXT_GOOGLE_SHEETS_TAB || 'Rekap Detail Kegiatan',
    googleSheetsAppsScriptUrl: process.env.NUXT_GOOGLE_SHEETS_APPS_SCRIPT_URL || '',
    googleSheetsCsvUrl: process.env.NUXT_GOOGLE_SHEETS_CSV_URL || '',
    googleSheetsApiKey: process.env.NUXT_GOOGLE_SHEETS_API_KEY || '',
    googleSheetsWebhookSecret: process.env.NUXT_GOOGLE_SHEETS_WEBHOOK_SECRET || '',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://eduversehealth.id',
      siteName: 'Eduverse Health Institute & Training Center',
      whatsappNumber: '6285786344033',
      contactEmail: 'info@eduversehealth.id',
      courseEmail: 'course@eduversehealth.id',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      title: 'Eduverse Health — Institute and Training Center',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Platform pembelajaran komprehensif & lembaga pelatihan bidang kesehatan Terakreditasi A (Paripurna) Kemenkes RI untuk dokter, perawat, apoteker, dokter gigi, dan manajemen rumah sakit.',
        },
        { name: 'theme-color', content: '#068FED' },
      ],
      link: [
        { rel: 'icon', type: 'image/webp', href: '/images/brand/favicon.webp' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Roboto:wght@400;500;700&display=swap',
        },
      ],
    },
  },

  nitro: {
    compressPublicAssets: true,
  },
})

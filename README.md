# Eduverse Health — Web Platform, Dynamic Training Calendar & CMS (Nuxt 4)

Reverse-engineered, ringan, responsif, dan **100% dinamis** untuk **Eduverse Health Institute & Training Center** (`PT. Smart Hospital Berkemajuan` — Terakreditasi **A Paripurna** Kemenkes RI). Dibangun menggunakan **Nuxt 4 (`4.7.1`)**, **Vue 3.5 (`3.5.47`)**, **Tailwind CSS v4**, **TypeScript**, dan **Nitro Server API**.

## Fitur Utama

- **Company Profile & Public Pages:** Beranda (Hero + Floating News Slider, About Us, Public Programs, Upcoming Events, Kalender Dinamis, Leadership Board, Why Choose, FAQ, Corporate CTA), `/about-us`, `/programs`, `/programs/[slug]` (silabus 3-course), `/news`, `/news/[slug]`, `/terms-of-conditions`, `/privacy-policy`, serta Shopping Cart (`CartDrawer`) untuk multi-pendaftaran.
- **Kalender Pelatihan Dinamis (`/schedule`):**
  - 3 mode tampilan: **Kalender Bulanan**, **Matriks Tahunan (Jan–Des)**, dan **Daftar Agenda** lengkap dengan filter kategori, status, format, dan pencarian.
  - Terisi 26 kegiatan resmi SIAKPEL/LMS Kemenkes RI 2026–2027 dengan **sinkronisasi langsung ke Google Sheets** (*Apps Script Webhook / CSV URL / API Key / Import CSV* — script tersedia di `docs/google-sheets-apps-script.gs`).
  - Terintegrasi **Google Calendar dua arah** (live RFC 5545 `.ics` feed di `/api/calendar/events.ics`, tombol *Add to Google Calendar* per event, serta sinkronisasi iCal / Google Calendar API v3).
- **Halaman Micro-Landing Event (`/events/[slug]`):**
  - Setiap kegiatan pada kalender memiliki halaman khusus yang dapat dibagikan (*shareable URL*) dengan **Flyer/Poster utuh + Zoom Lightbox**, tema, **Rundown acara per hari (WIB & JEP/JPL)**, daftar **Narasumber & Moderator**, tujuan pembelajaran, benefit, sasaran profesi, syarat LMS, dan sisa kuota real-time.
  - Seluruh bagian konten dinamis hanya tampil jika diisi, dan tetap terjaga (tidak tertimpa) saat Google Sheets tersinkronisasi.
- **Alur Pendaftaran 4-Track & Kepatuhan SIAKPEL/LMS:**
  - **Gratis (Auto-Confirmed)**, **Berbayar Individual (24h Seat Hold + Opsi DP 30% + Promo/Diskon Kolektif >= 5 peserta)**, **Corporate / B2B / In-House**, dan **Waitlist / Ajukan Batch Baru**.
  - Form 3 langkah dengan validasi NIK 16 digit, nama sertifikat, email LMS Plataran Sehat, pilihan profesi SIAKPEL, dan persetujuan UU PDP.
  - Portal publik **`/cek-pendaftaran`** dengan verifikasi 2-faktor (`Kode Booking + Email/WA`) untuk cek status dan unggah bukti transfer (tersimpan privat di `server/data/private-proofs/`, hanya dapat diakses Admin yang terautentikasi).
  - **1-Click Export Multi-Enroll LMS Plataran Sehat** dari panel Admin.
- **Full Dynamic CMS Admin Console (`/admin`):**
  - Tidak ada tautan `/admin` yang diekspos pada tampilan publik.
  - 9 modul dinamis: **Jadwal Event (Editor 4-Tab: Info Utama, Flyer & Dokumen, Rundown Acara, Narasumber & Detail)**, **Google Sheets Sync**, **Google Calendar**, **Pendaftar Masuk & Verifikasi Pembayaran**, **Program & Silabus**, **Berita & Artikel**, **Hero, About & CTA**, **Board & FAQ**, serta **Kontak & Legal**.

## Tech Stack

- **Framework:** Nuxt 4 (`^4.7.1`) + Vue 3.5 (`^3.5.47`) + TypeScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) — tipografi **Poppins** & **Roboto**
- **Icons:** `lucide-vue-next`
- **Validation:** Zod (`^4.6.7`)
- **Backend & Storage:** Nitro Node Server + atomic JSON store (`server/data/store.json`), runtime image uploads (`server/data/uploads/`), dan private payment proofs (`server/data/private-proofs/`)

## Quick Start (Lokal)

```bash
# 1. Install dependencies
npm install

# 2. Salin konfigurasi environment dan ubah kredensial Admin
cp .env.example .env

# 3. Jalankan development server (http://localhost:3000)
npm run dev

# 4. Verifikasi TypeScript & Production Build
npm run typecheck
npm run build
npm run preview
```

> Saat pertama kali dijalankan tanpa `server/data/store.json`, aplikasi otomatis melakukan *seeding* seluruh konten CMS dan 26 kegiatan resmi SIAKPEL 2026–2027 dari `shared/data/`.

## Panduan Hosting / Deployment Produksi

Karena penyimpanan CMS, unggahan media, dan bukti pembayaran menggunakan *filesystem* persisten (`server/data/`), aplikasi ini paling sesuai dijalankan pada **Node.js server dengan persistent storage**:

- **Rekomendasi:** VPS (Ubuntu + **PM2 / Systemd / Docker / Coolify / Dokploy** + Nginx/Caddy reverse proxy) atau PaaS berbasis container dengan **Persistent Volume** (seperti Railway / Render) yang di-mount ke direktori `server/data/`.
- **Build & Start Command:**
  ```bash
  npm ci
  npm run build
  node .output/server/index.mjs
  ```
- **Keamanan Produksi (Wajib):**
  1. Set `NUXT_ADMIN_EMAIL`, `NUXT_ADMIN_PASSWORD` (password kuat), dan `NUXT_SESSION_SECRET` (minimal 32 karakter acak) melalui environment variable server (jangan gunakan default dev).
  2. Set `NUXT_PUBLIC_SITE_URL` ke domain resmi (mis. `https://eduversehealth.id`).
  3. Pastikan direktori `server/data/` di-backup secara berkala dan **tidak** diekspos langsung oleh web server statis (Nginx/Caddy).

## Ringkasan API Endpoint

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/content` | Payload penuh konten CMS publik |
| `GET` | `/api/events` & `/api/events/[slug]` | Daftar & detail micro-landing event publik (disanitasi dari field internal) |
| `GET` | `/api/calendar/events.ics` | Live RFC 5545 iCalendar feed untuk Google / Apple / Outlook Calendar |
| `GET` | `/api/calendar/download?id=<id>` | Unduh file `.ics` per kegiatan |
| `POST` | `/api/registrations` | Pendaftaran 4-track + kalkulasi kuota & promo |
| `POST` | `/api/registrations/status` & `upload-proof` | Portal cek status & unggah bukti bayar 2-faktor (`/cek-pendaftaran`) |
| `POST` | `/api/webhooks/google-sheets` | Webhook sinkronisasi real-time dari Google Apps Script |
| `GET/POST/PUT/DELETE` | `/api/admin/*` | Endpoint terproteksi Admin CMS, Event, Sync, Bukti Bayar, dan Export LMS |

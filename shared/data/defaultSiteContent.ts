import type { SiteContentData } from '../types/eduverse'
import {
  ABOUT_US_CONTENT,
  BOARD_MEMBERS,
  EDUVERSE_INFO,
  FAQ_ITEMS,
  NEWS_ARTICLES,
  PAYMENT_METHODS,
  PUBLIC_PROGRAMS,
  TERMS_SECTIONS,
  WHY_CHOOSE_ITEMS,
} from './eduverseContent'

export function buildDefaultSiteContent(): SiteContentData {
  return {
    siteInfo: {
      brandName: EDUVERSE_INFO.brandName,
      fullTitle: EDUVERSE_INFO.fullTitle,
      tagline: EDUVERSE_INFO.tagline,
      legalEntity: EDUVERSE_INFO.legalEntity,
      accreditationNumber: EDUVERSE_INFO.accreditationNumber,
      accreditationLabel: EDUVERSE_INFO.accreditationLabel,
      address: EDUVERSE_INFO.address,
      phoneDisplay: EDUVERSE_INFO.phoneDisplay,
      whatsappNumber: '6285786344033',
      whatsappText:
        'Halo Eduverse Health, saya ingin bertanya mengenai program pelatihan dan jadwal terbaru.',
      email: EDUVERSE_INFO.email,
      courseEmail: EDUVERSE_INFO.courseEmail,
      instagram: EDUVERSE_INFO.instagram,
      instagramHandle: EDUVERSE_INFO.instagramHandle,
      logoLight: '/images/brand/logo-eduverse.webp',
      logoDark: '/images/brand/logo-variant-2.webp',
      logoMono: '/images/brand/logo-variant-1.webp',
      footerDesc: EDUVERSE_INFO.footerDesc,
      bankName: 'Bank Syariah Indonesia (BSI) / Virtual Account (Konfirmasi Admin Finance)',
      bankAccountNumber: 'Diinformasikan resmi pada Invoice / WhatsApp Admin Finance',
      bankAccountHolder: 'PT. Smart Hospital Berkemajuan (Eduverse Health)',
      taxNote: 'Badan hukum resmi PT. Smart Hospital Berkemajuan berstatus Non-PKP (invoice tanpa PPN; B2B/BUMN mendukung PPh 23 & e-Meterai PERURI).',
    },
    hero: {
      titlePrimary: 'Eduverse Health',
      titleAccent: 'Institute & Training Center',
      description: EDUVERSE_INFO.shortDesc,
      primaryCtaLabel: 'Browse Programs',
      primaryCtaLink: '/programs',
      secondaryCtaLabel: 'Kalender Pelatihan',
      secondaryCtaLink: '#kalender-pelatihan',
      image: '/images/hero/hero-slider.webp',
      imageBadge: 'Yogyakarta · Omni-Learning',
      facilityLabel: 'Fasilitas Praktik',
      facilityValue: 'Clinical Simulation Room',
      syncLabel: 'Sinkronisasi Jadwal',
      syncValue: 'Google Calendar Ready',
      metrics: [
        { value: 'A', label: 'Akreditasi Paripurna Kemenkes RI' },
        { value: '19+', label: 'Agenda Pelatihan Terjadwal' },
        { value: '3', label: 'Metode Omni-Learning' },
      ],
    },
    about: {
      homeHeadline: 'Eduverse Health Institute',
      homeHeadlineAccent: 'and Training Center',
      homeParagraph1: EDUVERSE_INFO.shortDesc,
      homeParagraph2: EDUVERSE_INFO.targetDesc,
      homeImage: '/images/about/about-bg.webp',
      headline: ABOUT_US_CONTENT.headline,
      subheadline: ABOUT_US_CONTENT.subheadline,
      heroImage: '/images/about/about-banner-2.webp',
      whoWeAre: [...ABOUT_US_CONTENT.whoWeAre],
      galleryImages: [
        '/images/about/gallery-1.webp',
        '/images/about/gallery-2.webp',
        '/images/about/gallery-3.webp',
        '/images/about/gallery-4.webp',
      ],
      methodologyIntro: ABOUT_US_CONTENT.methodologyIntro,
      methodologies: ABOUT_US_CONTENT.methodologies.map(m => ({ ...m })),
      vision: ABOUT_US_CONTENT.vision,
      missions: [...ABOUT_US_CONTENT.missions],
      scopes: ABOUT_US_CONTENT.scopes.map(s => ({ ...s })),
      ctaTitle: 'Ready to Upgrade Your Competence?',
      ctaSubtitle:
        'Bergabunglah dengan ribuan profesional kesehatan lainnya dan tingkatkan karir Anda bersama Eduverse Health.',
    },
    programs: PUBLIC_PROGRAMS.map((p, idx) => ({
      ...structuredClone(p),
      id: `prog-${idx + 1}`,
      published: true,
    })),
    board: BOARD_MEMBERS.map((b, idx) => ({
      ...b,
      id: `board-${idx + 1}`,
    })),
    whyChoose: {
      headline: 'Why Choose',
      headlineAccent: 'Eduverse Health?',
      intro:
        'Dirancang bersama akademisi universitas, pimpinan rumah sakit, dan praktisi klinis aktif agar setiap jam belajar berdampak nyata pada mutu pelayanan dan keselamatan pasien.',
      facilityImage: '/images/about/gallery-1.webp',
      facilityCaption: 'Sesi Pelatihan & Diskusi Klinis — Eduverse Health Training Center, Yogyakarta',
      items: WHY_CHOOSE_ITEMS.map((item, idx) => ({
        ...item,
        id: `why-${idx + 1}`,
      })),
    },
    faqs: FAQ_ITEMS.map((f, idx) => ({
      ...f,
      id: `faq-${idx + 1}`,
    })),
    news: NEWS_ARTICLES.map((n, idx) => ({
      ...structuredClone(n),
      id: `news-${idx + 1}`,
      published: true,
    })),
    paymentMethods: PAYMENT_METHODS.map(pm => ({ ...pm })),
    corporateCta: {
      eyebrow: 'B2B & Institutional Partnership',
      headline: 'Butuh Kurikulum In-House Training Khusus Rumah Sakit atau Instansi Anda?',
      description:
        'Tim Business Development Eduverse Health siap merancang program pengembangan SDM kesehatan terakreditasi Kemenkes RI yang disesuaikan dengan kebutuhan klinis dan akreditasi institusi Anda.',
      buttonLabel: 'Ajukan Proposal',
    },
    legal: {
      termsIntro:
        'Dengan melakukan transaksi pembelian atas produk pelatihan maupun barang fisik dari Eduverse Health (PT. Smart Hospital Berkemajuan), pelanggan dianggap telah memahami dan menyetujui syarat dan ketentuan berikut:',
      termsSections: TERMS_SECTIONS.map(sec => ({
        title: sec.title,
        items: [...sec.items],
      })),
      privacyIntro:
        'Eduverse Health Institute and Training Center (PT. Smart Hospital Berkemajuan) menghargai privasi setiap peserta pelatihan, tenaga kesehatan, dan mitra institusi.',
      privacySections: [
        {
          title: '1. Pengumpulan & Penggunaan Data',
          items: [
            'Data pribadi yang Anda kirimkan saat pendaftaran pelatihan (nama lengkap, email, nomor WhatsApp, institusi, dan profesi) hanya digunakan untuk keperluan administrasi pelatihan, pelaporan akreditasi/SKP Kemenkes RI, penerbitan sertifikat, dan komunikasi jadwal resmi.',
          ],
        },
        {
          title: '2. Keamanan & Pembagian Data',
          items: [
            'Data peserta tidak dibagikan kepada pihak ketiga tanpa persetujuan tertulis pelanggan, kecuali apabila diwajibkan oleh peraturan perundang-undangan atau sistem pelaporan resmi Kementerian Kesehatan RI.',
          ],
        },
        {
          title: '3. Hak Pelanggan & Kontak',
          items: [
            'Pelanggan berhak mengakses, memperbarui, atau meminta penghapusan data pribadi dengan menghubungi kami di info@eduversehealth.id atau telepon +62 857 8634 4033.',
          ],
        },
      ],
    },
    updatedAt: '2026-12-14T03:00:00.000Z',
  }
}

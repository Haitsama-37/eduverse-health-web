import { z } from 'zod'
import { deliveryFormatSchema, trainingCategorySchema } from './validation'

export const siteInfoSchema = z.object({
  brandName: z.string().trim().min(2).max(100),
  fullTitle: z.string().trim().min(2).max(160),
  tagline: z.string().trim().max(160),
  legalEntity: z.string().trim().min(2).max(140),
  accreditationNumber: z.string().trim().max(100),
  accreditationLabel: z.string().trim().max(140),
  address: z.string().trim().min(3).max(260),
  phoneDisplay: z.string().trim().min(6).max(40),
  whatsappNumber: z.string().trim().min(8).max(25),
  whatsappText: z.string().trim().max(300),
  email: z.string().trim().email(),
  courseEmail: z.string().trim().email(),
  instagram: z.string().trim().max(260),
  instagramHandle: z.string().trim().max(80),
  logoLight: z.string().trim().min(1).max(300),
  logoDark: z.string().trim().min(1).max(300),
  logoMono: z.string().trim().min(1).max(300),
  footerDesc: z.string().trim().max(400),
  bankName: z.string().trim().max(120).optional().or(z.literal('')),
  bankAccountNumber: z.string().trim().max(80).optional().or(z.literal('')),
  bankAccountHolder: z.string().trim().max(160).optional().or(z.literal('')),
  taxNote: z.string().trim().max(240).optional().or(z.literal('')),
})

export const heroSchema = z.object({
  titlePrimary: z.string().trim().min(2).max(120),
  titleAccent: z.string().trim().max(120),
  description: z.string().trim().min(10).max(800),
  primaryCtaLabel: z.string().trim().min(1).max(60),
  primaryCtaLink: z.string().trim().min(1).max(200),
  secondaryCtaLabel: z.string().trim().min(1).max(60),
  secondaryCtaLink: z.string().trim().min(1).max(200),
  image: z.string().trim().min(1).max(300),
  imageBadge: z.string().trim().max(100),
  facilityLabel: z.string().trim().max(80),
  facilityValue: z.string().trim().max(100),
  syncLabel: z.string().trim().max(80),
  syncValue: z.string().trim().max(100),
  metrics: z
    .array(
      z.object({
        value: z.string().trim().min(1).max(30),
        label: z.string().trim().min(1).max(80),
      }),
    )
    .min(1)
    .max(6),
})

export const aboutSchema = z.object({
  homeHeadline: z.string().trim().min(2).max(120),
  homeHeadlineAccent: z.string().trim().max(120),
  homeParagraph1: z.string().trim().min(10).max(1200),
  homeParagraph2: z.string().trim().max(1200),
  homeImage: z.string().trim().min(1).max(300),
  headline: z.string().trim().min(2).max(160),
  subheadline: z.string().trim().max(500),
  heroImage: z.string().trim().min(1).max(300),
  whoWeAre: z.array(z.string().trim().min(1).max(1500)).min(1),
  galleryImages: z.array(z.string().trim().min(1).max(300)),
  methodologyIntro: z.string().trim().max(400),
  methodologies: z.array(
    z.object({
      title: z.string().trim().min(1).max(100),
      description: z.string().trim().min(1).max(400),
    }),
  ),
  vision: z.string().trim().min(5).max(600),
  missions: z.array(z.string().trim().min(1).max(400)),
  scopes: z.array(
    z.object({
      title: z.string().trim().min(1).max(100),
      description: z.string().trim().min(1).max(400),
    }),
  ),
  ctaTitle: z.string().trim().max(140),
  ctaSubtitle: z.string().trim().max(300),
})

export const programItemSchema = z.object({
  id: z.string().trim().optional(),
  slug: z.string().trim().min(2).max(120),
  code: z.string().trim().min(1).max(20),
  title: z.string().trim().min(2).max(160),
  category: trainingCategorySchema,
  price: z.coerce.number().min(0),
  scheduleLabel: z.string().trim().max(80),
  startDate: z.string().trim().max(20).default('2026-05-01'),
  endDate: z.string().trim().max(20).default('2026-05-31'),
  format: deliveryFormatSchema,
  partner: z.string().trim().max(140),
  image: z.string().trim().min(1).max(300),
  shortDescription: z.string().trim().min(5).max(600),
  fullDescription: z.string().trim().min(5).max(3000),
  benefits: z.array(z.string().trim().min(1).max(200)),
  modules: z.array(
    z.object({
      title: z.string().trim().min(1).max(180),
      topics: z.array(z.string().trim().min(1).max(200)),
    }),
  ),
  published: z.boolean().default(true),
})

export const programsArraySchema = z.array(programItemSchema)

export const boardArraySchema = z.array(
  z.object({
    id: z.string().trim().optional(),
    name: z.string().trim().min(2).max(120),
    role: z.string().trim().min(2).max(100),
    institution: z.string().trim().min(2).max(160),
    image: z.string().trim().min(1).max(300),
  }),
)

export const whyChooseSectionSchema = z.object({
  headline: z.string().trim().min(2).max(100),
  headlineAccent: z.string().trim().max(100),
  intro: z.string().trim().max(500),
  facilityImage: z.string().trim().min(1).max(300),
  facilityCaption: z.string().trim().max(200),
  items: z.array(
    z.object({
      id: z.string().trim().optional(),
      number: z.string().trim().min(1).max(10),
      title: z.string().trim().min(2).max(120),
      description: z.string().trim().min(5).max(600),
    }),
  ),
})

export const faqsArraySchema = z.array(
  z.object({
    id: z.string().trim().optional(),
    question: z.string().trim().min(3).max(300),
    answer: z.string().trim().min(3).max(1600),
  }),
)

export const newsArraySchema = z.array(
  z.object({
    id: z.string().trim().optional(),
    slug: z.string().trim().min(2).max(160),
    title: z.string().trim().min(3).max(240),
    category: z.string().trim().min(2).max(80),
    date: z.string().trim().min(4).max(20),
    dateLabel: z.string().trim().min(3).max(50),
    image: z.string().trim().min(1).max(300),
    excerpt: z.string().trim().min(5).max(500),
    paragraphs: z.array(z.string().trim().min(1).max(3000)).min(1),
    author: z.string().trim().min(2).max(100),
    published: z.boolean().default(true),
  }),
)

export const paymentMethodsArraySchema = z.array(
  z.object({
    name: z.string().trim().min(1).max(60),
    image: z.string().trim().min(1).max(300),
  }),
)

export const corporateCtaSchema = z.object({
  eyebrow: z.string().trim().max(100),
  headline: z.string().trim().min(3).max(220),
  description: z.string().trim().min(5).max(600),
  buttonLabel: z.string().trim().min(1).max(60),
})

export const legalSchema = z.object({
  termsIntro: z.string().trim().max(800),
  termsSections: z.array(
    z.object({
      title: z.string().trim().min(1).max(160),
      items: z.array(z.string().trim().min(1).max(1500)),
    }),
  ),
  privacyIntro: z.string().trim().max(800),
  privacySections: z.array(
    z.object({
      title: z.string().trim().min(1).max(160),
      items: z.array(z.string().trim().min(1).max(1500)),
    }),
  ),
})

export const CMS_SECTION_SCHEMAS = {
  siteInfo: siteInfoSchema,
  hero: heroSchema,
  about: aboutSchema,
  programs: programsArraySchema,
  board: boardArraySchema,
  whyChoose: whyChooseSectionSchema,
  faqs: faqsArraySchema,
  news: newsArraySchema,
  paymentMethods: paymentMethodsArraySchema,
  corporateCta: corporateCtaSchema,
  legal: legalSchema,
} as const

import { defineRouting } from 'next-intl/routing'

export const locales = ['en', 'id'] as const

export type Locale = (typeof locales)[number]

export const routing = defineRouting({
  locales,
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // The address decides the language: ikrar.dev is English for everyone, and Indonesian is one
  // press away at /id. The device's language is not followed (the owner's choice).
  localeDetection: false,
})

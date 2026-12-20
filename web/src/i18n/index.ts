import { createI18n } from 'vue-i18n'
import en from './locales/en.json'
import hi from './locales/hi.json'
import type { Locale } from '@/types'

const STORAGE_KEY = 'bw_locale'

function detectInitialLocale(): Locale {
  const params = new URLSearchParams(window.location.search)
  const fromQuery = params.get('lang')
  if (fromQuery === 'en' || fromQuery === 'hi') return fromQuery

  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'en' || saved === 'hi') return saved
  return 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLocale(),
  fallbackLocale: 'en',
  messages: { en, hi },
})

export function setAppLocale(locale: Locale) {
  i18n.global.locale.value = locale
  localStorage.setItem(STORAGE_KEY, locale)
  document.documentElement.lang = locale
}

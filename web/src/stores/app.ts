import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { apiRequest } from '@/api/client'
import type { Currency, Locale, PublicConfigDTO } from '@/types'
import { setAppLocale } from '@/i18n'

const CURRENCY_KEY = 'bw_currency'

export const useAppStore = defineStore('app', () => {
  const config = ref<PublicConfigDTO | null>(null)
  const currency = ref<Currency>((localStorage.getItem(CURRENCY_KEY) as Currency) || 'INR')
  const locale = ref<Locale>((localStorage.getItem('bw_locale') as Locale) || 'en')

  const validCurrency = computed<Currency>(() =>
    ['INR', 'USD', 'EUR', 'GBP'].includes(currency.value) ? currency.value : 'INR'
  )

  async function loadPublicConfig() {
    try {
      const res = await apiRequest<{ data: PublicConfigDTO }>('/config/public')
      config.value = res.data
    } catch {
      // Non-fatal fallback defaults
    }
  }

  function setCurrency(next: Currency) {
    currency.value = next
    localStorage.setItem(CURRENCY_KEY, next)
  }

  function setLocale(next: Locale) {
    locale.value = next
    setAppLocale(next)
  }

  function formatMinor(amountMinor: number, cur?: Currency): string {
    const target = cur || validCurrency.value
    const value = Math.max(0, amountMinor) / 100
    try {
      return new Intl.NumberFormat(target === 'INR' ? 'en-IN' : 'en-US', {
        style: 'currency',
        currency: target,
        maximumFractionDigits: value % 1 === 0 ? 0 : 2,
      }).format(value)
    } catch {
      return `${target} ${value.toFixed(2)}`
    }
  }

  function formatBookPrice(book: { isFree: boolean; prices: Record<Currency, number> }): string {
    if (book.isFree || (book.prices?.[validCurrency.value] ?? 0) <= 0) {
      return locale.value === 'hi' ? 'निःशुल्क' : 'Free'
    }
    return formatMinor(book.prices[validCurrency.value], validCurrency.value)
  }

  return {
    config,
    currency: validCurrency,
    locale,
    loadPublicConfig,
    setCurrency,
    setLocale,
    formatMinor,
    formatBookPrice,
  }
})

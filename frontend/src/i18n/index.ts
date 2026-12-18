import { useMemo } from 'react'
import { useAppStore, type Language } from '../store/useAppStore'
import { messages, type Messages } from './messages'

export { messages }
export type { Messages }

const locales: Record<Language, string> = { fa: 'fa-IR', en: 'en-US' }

export function interpolate(text: string, vars: Record<string, string | number> = {}) {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''))
}

export function formatNumber(value: number, language: Language, maximumFractionDigits = 1) {
  return new Intl.NumberFormat(locales[language], { maximumFractionDigits }).format(value)
}

/** Two-digit number (07, ۰۷) in the language's digits. */
export function formatTwoDigits(value: number, language: Language) {
  return new Intl.NumberFormat(locales[language], { minimumIntegerDigits: 2, useGrouping: false }).format(value)
}

/** Formats "HH:MM" or "HH:MM:SS" as 24-hour time with the language's digits. */
export function formatTime(value: string | null | undefined, language: Language) {
  if (!value) return '—'
  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date(2000, 0, 1, hours, minutes)
  return new Intl.DateTimeFormat(locales[language], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
}

function parseIsoDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Formats a YYYY-MM-DD date. Persian uses the Solar Hijri calendar. */
export function formatDate(iso: string, language: Language, options: Intl.DateTimeFormatOptions) {
  const locale = language === 'fa' ? 'fa-IR-u-ca-persian' : locales.en
  return new Intl.DateTimeFormat(locale, options).format(parseIsoDate(iso))
}

export function useI18n() {
  const language = useAppStore((state) => state.language)

  return useMemo(() => {
    const m = messages[language]
    return {
      language,
      m,
      dir: language === 'fa' ? 'rtl' as const : 'ltr' as const,
      t: interpolate,
      num: (value: number, digits = 1) => formatNumber(value, language, digits),
      pct: (fraction: number) =>
        new Intl.NumberFormat(locales[language], { style: 'percent', maximumFractionDigits: 0 }).format(fraction),
      time: (value: string | null | undefined) => formatTime(value, language),
      two: (value: number) => formatTwoDigits(value, language),
      date: (iso: string, options: Intl.DateTimeFormatOptions) => formatDate(iso, language, options),
    }
  }, [language])
}

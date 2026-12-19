import { describe, expect, it } from 'vitest'
import { formatDate, formatNumber, formatTime, formatTwoDigits, interpolate, messages } from '.'

type Tree = { [key: string]: string | Tree }

function leaves(tree: Tree, prefix = ''): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value] as [string, string]] : leaves(value, `${prefix}${key}.`))
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

describe('messages', () => {
  const fa = Object.fromEntries(leaves(messages.fa as unknown as Tree))
  const en = Object.fromEntries(leaves(messages.en as unknown as Tree))

  it('has the same keys in Persian and English', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fa).sort())
  })

  it('has no empty text', () => {
    const empty = Object.entries({ ...fa, ...en }).filter(([, text]) => !text.trim())
    expect(empty).toEqual([])
  })

  it('uses the same {placeholders} in both languages', () => {
    const mismatched = Object.keys(fa).filter((key) => placeholders(fa[key]).join() !== placeholders(en[key]).join())
    expect(mismatched).toEqual([])
  })
})

describe('formatting', () => {
  it('fills placeholders and leaves unknown ones empty', () => {
    expect(interpolate('{greeting}, {name}', { greeting: 'Hi', name: 'Sara' })).toBe('Hi, Sara')
    expect(interpolate('{missing}!')).toBe('!')
  })

  it('writes numbers with Persian digits in Persian', () => {
    expect(formatNumber(142, 'fa')).toBe('۱۴۲')
    expect(formatNumber(142, 'en')).toBe('142')
    expect(formatTwoDigits(7, 'fa')).toBe('۰۷')
    expect(formatTwoDigits(7, 'en')).toBe('07')
  })

  it('shows 24-hour times, without seconds', () => {
    expect(formatTime('21:05:00', 'en')).toBe('21:05')
    expect(formatTime('07:30', 'fa')).toBe('۰۷:۳۰')
    expect(formatTime(null, 'en')).toBe('—')
  })

  it('uses the Solar Hijri calendar for Persian dates', () => {
    // 21 March 2026 is 1 Farvardin 1405.
    expect(formatDate('2026-03-21', 'fa', { year: 'numeric', month: 'numeric', day: 'numeric' })).toBe('۱۴۰۵/۱/۱')
    expect(formatDate('2026-03-21', 'en', { year: 'numeric', month: 'short', day: 'numeric' })).toBe('Mar 21, 2026')
  })
})

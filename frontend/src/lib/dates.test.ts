import { afterEach, describe, expect, it, vi } from 'vitest'
import { daysAgoIso, nowTime, shiftTime, shortTime, toIsoDate, toMinutes, todayIso } from './dates'

afterEach(() => vi.useRealTimers())

describe('dates', () => {
  it('formats local dates as YYYY-MM-DD', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('counts days back across month and year boundaries', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 2, 9, 5))
    expect(todayIso()).toBe('2026-01-02')
    expect(daysAgoIso(3)).toBe('2025-12-30')
    expect(nowTime()).toBe('09:05')
  })

  it('converts HH:MM to minutes', () => {
    expect(toMinutes('00:00')).toBe(0)
    expect(toMinutes('13:45')).toBe(825)
  })

  it('shifts times and wraps around midnight both ways', () => {
    expect(shiftTime('08:00', 120)).toBe('10:00')
    expect(shiftTime('23:30', 45)).toBe('00:15')
    expect(shiftTime('00:10', -15)).toBe('23:55')
  })

  it('trims seconds from API times and falls back when empty', () => {
    expect(shortTime('07:30:00')).toBe('07:30')
    expect(shortTime(null, '08:00')).toBe('08:00')
    expect(shortTime(undefined)).toBe('')
  })
})

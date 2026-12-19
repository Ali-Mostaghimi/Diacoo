import { describe, expect, it } from 'vitest'
import { average, glucoseRange, suggestGlucoseTag, TARGET_HIGH, TARGET_LOW } from './glucose'

describe('glucoseRange', () => {
  it('uses the 70–180 mg/dL target range, inclusive at both ends', () => {
    expect(glucoseRange(TARGET_LOW - 1)).toBe('low')
    expect(glucoseRange(TARGET_LOW)).toBe('inRange')
    expect(glucoseRange(120)).toBe('inRange')
    expect(glucoseRange(TARGET_HIGH)).toBe('inRange')
    expect(glucoseRange(TARGET_HIGH + 1)).toBe('high')
  })
})

describe('suggestGlucoseTag', () => {
  it.each([
    ['06:30', 'fasting'],
    ['08:59', 'fasting'],
    ['09:00', 'after_breakfast'],
    ['12:00', 'before_lunch'],
    ['15:00', 'after_lunch'],
    ['19:00', 'before_dinner'],
    ['21:00', 'after_dinner'],
    ['23:30', 'bedtime'],
  ])('suggests the tag for %s', (time, tag) => {
    expect(suggestGlucoseTag(time)).toBe(tag)
  })
})

describe('average', () => {
  it('returns null for no values and the mean otherwise', () => {
    expect(average([])).toBeNull()
    expect(average([100, 150, 200])).toBe(150)
  })
})

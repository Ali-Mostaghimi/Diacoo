import type { GlucoseTag } from '../types'
import { toMinutes } from './dates'

export const TARGET_LOW = 70
export const TARGET_HIGH = 180

export type GlucoseRange = 'low' | 'inRange' | 'high'

export function glucoseRange(value: number): GlucoseRange {
  if (value < TARGET_LOW) return 'low'
  if (value > TARGET_HIGH) return 'high'
  return 'inRange'
}

export const glucoseTags: GlucoseTag[] = [
  'fasting', 'after_breakfast', 'before_lunch', 'after_lunch', 'before_dinner', 'after_dinner', 'bedtime',
]

/** Picks the most likely tag for a reading taken now, based on the clock. */
export function suggestGlucoseTag(time: string): GlucoseTag {
  const minutes = toMinutes(time)
  if (minutes < 9 * 60) return 'fasting'
  if (minutes < 11 * 60 + 30) return 'after_breakfast'
  if (minutes < 13 * 60 + 30) return 'before_lunch'
  if (minutes < 17 * 60) return 'after_lunch'
  if (minutes < 20 * 60 + 30) return 'before_dinner'
  if (minutes < 22 * 60 + 30) return 'after_dinner'
  return 'bedtime'
}

export function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
}

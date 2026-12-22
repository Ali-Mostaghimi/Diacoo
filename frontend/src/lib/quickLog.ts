import type { Messages } from '../i18n/messages'
import { formatNumber, interpolate } from '../i18n'
import type { Profile, StressEntry } from '../types'
import { outboxTarget } from './outbox'
import type { Reminder } from './schedule'

/**
 * The questions the Android app asks inside a reminder's notification, so an
 * entry can be logged without opening the app. QuickLog.kt draws them and saves
 * the answers. `{value}` in `format` is replaced by the answer.
 */
type Step = { name: string; prompt: string; format?: string } & (
  | { input: 'number'; action: string; min: number; max: number; decimals: number; invalid: string; suggestion?: { label: string; value: number } }
  | { input: 'choice'; options: Array<{ value: string | number; label: string; icon?: string }> }
)

export type QuickLog = {
  userId: number
  path: string
  language: string
  fields: Record<string, unknown>
  steps: Step[]
  texts: { saved: string; sending: string; undo: string; tooLate: string; failed: string }
}

const moodIcons: Record<StressEntry['mood'], string> = {
  calm_energetic: '😌',
  tired_unmotivated: '😴',
  anxious_worried: '😟',
  angry_upset: '😠',
  afraid_panicked: '😨',
}

/** Undefined outside the Android app, and in versions of it without an outbox. */
export function buildQuickLog(reminder: Reminder, profile: Profile, m: Messages): QuickLog | undefined {
  const target = outboxTarget(reminder.type)
  if (!target) return undefined
  const { saved, sending, undo, tooLate, failed } = m.quickLog
  const base = { ...target, language: profile.language, texts: { saved, sending, undo, tooLate, failed } }
  const num = (value: number) => formatNumber(value, profile.language)
  const number = (name: string, min: number, max: number, decimals: number, unit: string) => ({
    name,
    input: 'number' as const,
    min,
    max,
    decimals,
    format: `{value} ${unit}`,
    invalid: interpolate(m.quickLog.invalid, { min: num(min), max: num(max) }),
  })

  if (reminder.type === 'glucose') {
    const steps: Step[] = [
      { ...number('value', 20, 600, 0, m.common.mgdl), prompt: m.quickLog.glucosePrompt, action: m.quickLog.glucoseAction },
    ]
    if (reminder.glucoseTag === 'fasting') {
      steps.push({
        name: 'sleep_quality',
        input: 'choice',
        prompt: m.glucose.sleepQuality,
        format: m.history.sleepQuality,
        options: [1, 2, 3, 4, 5].map((value) => ({ value, label: num(value) })),
      })
    }
    return { ...base, fields: { tag: reminder.glucoseTag }, steps }
  }

  if (reminder.type === 'stress') {
    const moods = Object.keys(moodIcons) as Array<StressEntry['mood']>
    return {
      ...base,
      fields: { period: reminder.id === 'stress_morning' ? 'morning' : 'evening' },
      steps: [{
        name: 'mood',
        input: 'choice',
        prompt: m.stress.subtitle,
        options: moods.map((value) => ({ value, label: m.quickLog.moods[value], icon: moodIcons[value] })),
      }],
    }
  }

  const dose = Number(profile.lantus_dose)
  return {
    ...base,
    fields: { type: 'lantus' },
    steps: [{
      ...number('amount', 0.5, 100, 1, m.common.unit),
      prompt: m.quickLog.dosePrompt,
      action: dose ? m.quickLog.otherDose : m.quickLog.doseAction,
      suggestion: dose ? { label: interpolate(m.quickLog.usualDose, { dose: num(dose) }), value: dose } : undefined,
    }],
  }
}

import { afterEach, beforeEach, expect, it } from 'vitest'
import { messages } from '../i18n'
import { useAppStore } from '../store/useAppStore'
import { makeProfile, makeUser } from '../test/fixtures'
import { buildQuickLog } from './quickLog'
import { buildSchedule, type ReminderId } from './schedule'

function quickLog(id: ReminderId, overrides = {}) {
  const profile = makeProfile(overrides)
  return buildQuickLog(buildSchedule(profile).find((reminder) => reminder.id === id)!, profile, messages[profile.language])
}

beforeEach(() => {
  useAppStore.setState({ user: makeUser() })
  window.DiacooNative = { enqueueEntry: () => 'ok', outboxState: () => '{}' } as unknown as typeof window.DiacooNative
})
afterEach(() => { delete window.DiacooNative })

it('asks for the reading, and for sleep only after waking up', () => {
  expect(quickLog('glucose_after_lunch')).toMatchObject({
    userId: 1, path: '/api/tracking/glucose-readings/', language: 'fa', fields: { tag: 'after_lunch' },
    steps: [{ name: 'value', input: 'number', min: 20, max: 600 }],
  })
  expect(quickLog('glucose_fasting')!.steps.map((step) => step.name)).toEqual(['value', 'sleep_quality'])
})

it('offers the usual Lantus dose when there is one', () => {
  expect(quickLog('lantus_daily', { language: 'en' })).toMatchObject({
    fields: { type: 'lantus' }, steps: [{ name: 'amount', suggestion: { label: 'I took 18 units', value: 18 } }],
  })
  expect(quickLog('lantus_daily', { lantus_dose: null })!.steps[0]).toMatchObject({ suggestion: undefined })
})

it('offers the five moods for the right part of the day', () => {
  const evening = quickLog('stress_evening')!
  expect(evening.fields).toEqual({ period: 'evening' })
  expect(evening.steps[0]).toMatchObject({ name: 'mood', options: { length: 5 } })
})

it('offers the NovoRapid dose of that meal', () => {
  expect(quickLog('novorapid_lunch', { language: 'en' })).toMatchObject({
    path: '/api/tracking/insulin-doses/', fields: { type: 'novorapid' }, steps: [{ name: 'amount', suggestion: { value: 8 } }],
  })
})

it('asks for the carbs of a meal, and for the length and intensity of an activity', () => {
  expect(quickLog('meal_dinner')).toMatchObject({
    path: '/api/tracking/meals/', fields: { meal: 'dinner' }, dueAfterMinutes: 5, steps: [{ name: 'carbs', options: { length: 5 } }],
  })
  const activity = quickLog('activity_daily')!
  expect(activity.path).toBe('/api/tracking/activities/')
  expect(activity.minutesBefore).toBe('duration_minutes')
  expect(activity.steps.map((step) => step.name)).toEqual(['duration_minutes', 'intensity'])
})

it('is left out in browsers', () => {
  delete window.DiacooNative
  expect(quickLog('lantus_daily')).toBeUndefined()
})

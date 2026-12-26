import { describe, expect, it } from 'vitest'
import { makeProfile } from '../test/fixtures'
import type { GlucoseReading, InsulinDose, StressEntry } from '../types'
import { buildSchedule, isReminderDone, nextOccurrence } from './schedule'

describe('buildSchedule', () => {
  it('turns the routine into daily reminders sorted by time', () => {
    const schedule = buildSchedule(makeProfile())
    expect(schedule.map((reminder) => [reminder.id, reminder.time])).toEqual([
      ['glucose_fasting', '07:00'],
      ['meal_breakfast', '07:55'],
      ['novorapid_breakfast', '08:15'],
      ['glucose_after_breakfast', '10:00'],
      ['stress_morning', '10:30'],
      ['glucose_before_lunch', '12:45'],
      ['meal_lunch', '12:55'],
      ['novorapid_lunch', '13:15'],
      ['glucose_after_lunch', '15:00'],
      ['stress_evening', '18:30'],
      ['activity_daily', '18:30'],
      ['glucose_before_dinner', '19:45'],
      ['meal_dinner', '19:55'],
      ['novorapid_dinner', '20:15'],
      ['glucose_after_dinner', '22:00'],
      ['lantus_daily', '22:00'],
      ['glucose_bedtime', '23:00'],
    ])
  })

  it('moves the reminders around a meal to its usual time, and nothing else', () => {
    const times = (schedule: ReturnType<typeof buildSchedule>) => Object.fromEntries(schedule.map((reminder) => [reminder.id, reminder.time]))
    const learned = buildSchedule(makeProfile({ usual_meal_times: { lunch: '14:20', dinner: '00:02' } }))
    expect(times(learned)).toEqual({
      ...times(buildSchedule(makeProfile())),
      glucose_before_lunch: '14:05', meal_lunch: '14:15', novorapid_lunch: '14:35', glucose_after_lunch: '16:20',
      glucose_before_dinner: '23:47', meal_dinner: '23:57', novorapid_dinner: '00:17', glucose_after_dinner: '02:02',
    })
  })

  it('reminds of NovoRapid only for meals with a dose', () => {
    const schedule = buildSchedule(makeProfile({ novorapid_breakfast_dose: null, novorapid_dinner_dose: '0.0' }))
    expect(schedule.filter((reminder) => reminder.id.startsWith('novorapid')).map((reminder) => reminder.id)).toEqual(['novorapid_lunch'])
  })

  it('links each glucose reminder to the form with its tag', () => {
    const fasting = buildSchedule(makeProfile()).find((reminder) => reminder.id === 'glucose_fasting')
    expect(fasting).toMatchObject({ type: 'glucose', glucoseTag: 'fasting', route: '/log/glucose?tag=fasting' })
  })

  it('uses sensible defaults when the routine is empty', () => {
    const empty = makeProfile({
      wake_time: null, sleep_time: null, breakfast_time: null, lunch_time: null, dinner_time: null,
      lantus_time: null, morning_stress_time: null, evening_stress_time: null,
    })
    expect(buildSchedule(empty).map((reminder) => reminder.time)).toEqual(buildSchedule(makeProfile()).map((reminder) => reminder.time))
  })
})

describe('isReminderDone', () => {
  const schedule = buildSchedule(makeProfile())
  const byId = (id: string) => schedule.find((reminder) => reminder.id === id)!
  const none = { glucose: [], stress: [], insulin: [], meal: [], activity: [] }

  it('matches glucose reminders by tag', () => {
    const reading = { tag: 'fasting' } as GlucoseReading
    expect(isReminderDone(byId('glucose_fasting'), { ...none, glucose: [reading] })).toBe(true)
    expect(isReminderDone(byId('glucose_bedtime'), { ...none, glucose: [reading] })).toBe(false)
  })

  it('matches mood reminders by period and Lantus by insulin type', () => {
    const morning = { period: 'morning' } as StressEntry
    expect(isReminderDone(byId('stress_morning'), { ...none, stress: [morning] })).toBe(true)
    expect(isReminderDone(byId('stress_evening'), { ...none, stress: [morning] })).toBe(false)
    expect(isReminderDone(byId('lantus_daily'), { ...none, insulin: [{ type: 'novorapid' } as InsulinDose] })).toBe(false)
    expect(isReminderDone(byId('lantus_daily'), { ...none, insulin: [{ type: 'lantus' } as InsulinDose] })).toBe(true)
  })
})

describe('isReminderDone for meals', () => {
  const schedule = buildSchedule(makeProfile())
  const done = (id: string, today: object) =>
    isReminderDone(schedule.find((reminder) => reminder.id === id)!, { glucose: [], stress: [], insulin: [], meal: [], activity: [], ...today })

  it('counts a NovoRapid dose for the meal it was taken at', () => {
    const insulin = [{ type: 'novorapid', time: '13:20:00' }]
    expect(done('novorapid_lunch', { insulin })).toBe(true)
    expect(done('novorapid_dinner', { insulin })).toBe(false)
    expect(done('novorapid_lunch', { insulin: [{ type: 'lantus', time: '13:20:00' }] })).toBe(false)
  })

  it('matches meals by type and any activity', () => {
    expect(done('meal_lunch', { meal: [{ meal: 'lunch' }] })).toBe(true)
    expect(done('meal_dinner', { meal: [{ meal: 'lunch' }] })).toBe(false)
    expect(done('activity_daily', { activity: [{}] })).toBe(true)
  })
})

describe('nextOccurrence', () => {
  const from = new Date(2026, 5, 10, 12, 0)

  it('is later today when the time has not passed yet', () => {
    expect(new Date(nextOccurrence('18:30', from))).toEqual(new Date(2026, 5, 10, 18, 30))
  })

  it('is tomorrow when the time has passed or is right now', () => {
    expect(new Date(nextOccurrence('07:00', from))).toEqual(new Date(2026, 5, 11, 7, 0))
    expect(new Date(nextOccurrence('12:00', from))).toEqual(new Date(2026, 5, 11, 12, 0))
  })
})

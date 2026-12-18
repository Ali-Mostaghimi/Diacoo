import type { Messages } from '../i18n/messages'
import type { Alarm, GlucoseReading, GlucoseTag, InsulinDose, Profile, StressEntry } from '../types'
import { shiftTime, shortTime, toMinutes } from './dates'

export type ReminderId = Exclude<keyof Messages['reminders'], 'notificationBody'>

export type Reminder = {
  id: ReminderId
  type: Alarm['type']
  time: string
  route: string
  glucoseTag?: GlucoseTag
}

/** Builds the daily reminder plan from a user's routine, sorted by time. */
export function buildSchedule(profile: Profile): Reminder[] {
  const wake = shortTime(profile.wake_time, '07:00')
  const breakfast = shortTime(profile.breakfast_time, '08:00')
  const lunch = shortTime(profile.lunch_time, '13:00')
  const dinner = shortTime(profile.dinner_time, '20:00')
  const glucose = (id: ReminderId, time: string, glucoseTag: GlucoseTag): Reminder =>
    ({ id, type: 'glucose', time, glucoseTag, route: `/log/glucose?tag=${glucoseTag}` })

  return [
    glucose('glucose_fasting', wake, 'fasting'),
    glucose('glucose_after_breakfast', shiftTime(breakfast, 120), 'after_breakfast'),
    { id: 'stress_morning' as const, type: 'stress' as const, time: shortTime(profile.morning_stress_time, '10:30'), route: '/log/stress?period=morning' },
    glucose('glucose_before_lunch', shiftTime(lunch, -15), 'before_lunch'),
    glucose('glucose_after_lunch', shiftTime(lunch, 120), 'after_lunch'),
    { id: 'stress_evening' as const, type: 'stress' as const, time: shortTime(profile.evening_stress_time, '18:30'), route: '/log/stress?period=evening' },
    glucose('glucose_before_dinner', shiftTime(dinner, -15), 'before_dinner'),
    glucose('glucose_after_dinner', shiftTime(dinner, 120), 'after_dinner'),
    glucose('glucose_bedtime', shortTime(profile.sleep_time, '23:00'), 'bedtime'),
    { id: 'lantus_daily' as const, type: 'insulin' as const, time: shortTime(profile.lantus_time, '22:00'), route: '/log/insulin?type=lantus' },
  ].sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
}

type TodayEntries = { glucose: GlucoseReading[]; stress: StressEntry[]; insulin: InsulinDose[] }

/** Whether today's entries already cover a reminder. */
export function isReminderDone(reminder: Reminder, today: TodayEntries) {
  if (reminder.glucoseTag) return today.glucose.some((entry) => entry.tag === reminder.glucoseTag)
  if (reminder.id === 'stress_morning') return today.stress.some((entry) => entry.period === 'morning')
  if (reminder.id === 'stress_evening') return today.stress.some((entry) => entry.period === 'evening')
  return today.insulin.some((entry) => entry.type === 'lantus')
}

/** The next time (epoch ms) a daily HH:MM reminder will fire. */
export function nextOccurrence(time: string, from = new Date()) {
  const [hours, minutes] = time.split(':').map(Number)
  const next = new Date(from)
  next.setHours(hours, minutes, 0, 0)
  if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 1)
  return next.getTime()
}

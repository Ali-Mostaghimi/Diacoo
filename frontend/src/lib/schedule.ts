import { messages, type Messages } from '../i18n/messages'
import type { Activity, Alarm, GlucoseReading, GlucoseTag, InsulinDose, MainMeal, Meal, Profile, StressEntry } from '../types'
import { shiftTime, shortTime, toMinutes } from './dates'

export type ReminderId = Exclude<keyof Messages['reminders'], 'notificationBody'>

/** Every reminder there can be, also those the user's routine leaves out. */
export const reminderIds = Object.keys(messages.fa.reminders).filter((key) => key !== 'notificationBody') as ReminderId[]

export type Reminder = {
  id: ReminderId
  type: Alarm['type']
  time: string
  route: string
  glucoseTag?: GlucoseTag
  /** The meal a meal or NovoRapid reminder is about. */
  meal?: MainMeal
}

/** How long before the usual meal time the reminder to log it comes. */
export const MEAL_LEAD_MINUTES = 5

/** NovoRapid is injected after eating, so its reminder comes this long after the usual meal time. */
const NOVORAPID_DELAY_MINUTES = 15

const defaultMealTimes: Record<MainMeal, string> = { breakfast: '08:00', lunch: '13:00', dinner: '20:00' }

function routineMealTime(profile: Profile, meal: MainMeal) {
  return shortTime(profile[`${meal}_time`], defaultMealTimes[meal])
}

/** When the user really eats, learned from logged meals; until there are enough, the time in the routine. */
export function usualMealTime(profile: Profile, meal: MainMeal) {
  return profile.usual_meal_times?.[meal] ?? routineMealTime(profile, meal)
}

/** Builds the daily reminder plan from a user's routine and usual meal times, sorted by time. */
export function buildSchedule(profile: Profile): Reminder[] {
  const wake = shortTime(profile.wake_time, '07:00')
  const breakfast = usualMealTime(profile, 'breakfast')
  const lunch = usualMealTime(profile, 'lunch')
  const dinner = usualMealTime(profile, 'dinner')
  const glucose = (id: ReminderId, time: string, glucoseTag: GlucoseTag): Reminder =>
    ({ id, type: 'glucose', time, glucoseTag, route: `/log/glucose?tag=${glucoseTag}` })
  const mealTimes = Object.entries({ breakfast, lunch, dinner }) as Array<[MainMeal, string]>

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
    // NovoRapid is only for the meals the user has set a dose for.
    ...mealTimes.filter(([meal]) => Number(profile[`novorapid_${meal}_dose`]) > 0).map(([meal, time]): Reminder =>
      ({ id: `novorapid_${meal}`, type: 'insulin', meal, time: shiftTime(time, NOVORAPID_DELAY_MINUTES), route: `/log/insulin?type=novorapid&meal=${meal}` })),
    ...mealTimes.map(([meal, time]): Reminder =>
      ({ id: `meal_${meal}`, type: 'meal', meal, time: shiftTime(time, -MEAL_LEAD_MINUTES), route: `/log/meal?meal=${meal}` })),
    { id: 'activity_daily' as const, type: 'activity' as const, time: shiftTime(routineMealTime(profile, 'dinner'), -90), route: '/log/activity' },
  ].sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
}

export type TodayEntries = {
  glucose: GlucoseReading[]
  stress: StressEntry[]
  insulin: InsulinDose[]
  meal: Meal[]
  activity: Activity[]
}

/** How far from its reminder a NovoRapid dose still counts as the one for it. */
const DOSE_WINDOW_MINUTES = 120

/** Whether today's entries already cover a reminder. */
export function isReminderDone(reminder: Reminder, today: TodayEntries) {
  if (reminder.glucoseTag) return today.glucose.some((entry) => entry.tag === reminder.glucoseTag)
  if (reminder.id === 'stress_morning') return today.stress.some((entry) => entry.period === 'morning')
  if (reminder.id === 'stress_evening') return today.stress.some((entry) => entry.period === 'evening')
  if (reminder.type === 'meal') return today.meal.some((entry) => entry.meal === reminder.meal)
  if (reminder.type === 'activity') return today.activity.length > 0
  if (reminder.meal) {
    return today.insulin.some((entry) => entry.type === 'novorapid'
      && Math.abs(toMinutes(entry.time) - toMinutes(reminder.time)) <= DOSE_WINDOW_MINUTES)
  }
  return today.insulin.some((entry) => entry.type === 'lantus')
}

/** An entry longer before a reminder than this may belong to the night before, such as a bedtime reading at 00:20. */
const EARLY_ENTRY_MINUTES = 6 * 60

/**
 * Whether today's entries make a reminder that is still ahead pointless. Only for
 * entries that say which reminder they answer: a NovoRapid dose is matched by its
 * time alone, and a wrong guess would silence a reminder to inject.
 */
export function canSkipToday(reminder: Reminder, today: TodayEntries) {
  const soonBefore = ({ time }: { time: string }) => toMinutes(reminder.time) - toMinutes(time) <= EARLY_ENTRY_MINUTES
  return ['meal', 'glucose', 'stress'].includes(reminder.type) && isReminderDone(reminder, {
    ...today,
    meal: today.meal.filter(soonBefore),
    glucose: today.glucose.filter(soonBefore),
    stress: today.stress.filter(soonBefore),
  })
}

/** The next time (epoch ms) a daily HH:MM reminder will fire. */
export function nextOccurrence(time: string, from = new Date()) {
  const [hours, minutes] = time.split(':').map(Number)
  const next = new Date(from)
  next.setHours(hours, minutes, 0, 0)
  if (next.getTime() <= from.getTime()) next.setDate(next.getDate() + 1)
  return next.getTime()
}

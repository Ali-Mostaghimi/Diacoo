import type { Messages } from '../i18n/messages'
import { interpolate } from '../i18n'
import type { Alarm, Profile } from '../types'
import { buildQuickLog } from './quickLog'
import { buildSchedule, canSkipToday, isReminderDone, nextOccurrence, reminderIds, type Reminder, type TodayEntries } from './schedule'

const FALLBACK_ALARMS_KEY = 'diacoo:fallback-alarms'

function bridge() {
  return typeof window === 'undefined' ? undefined : window.DiacooNative
}

function readFallbackAlarms(): Alarm[] {
  const rawValue = window.localStorage.getItem(FALLBACK_ALARMS_KEY)
  return rawValue ? JSON.parse(rawValue) : []
}

function writeFallbackAlarms(alarms: Alarm[]) {
  window.localStorage.setItem(FALLBACK_ALARMS_KEY, JSON.stringify(alarms))
}

export const diacooNative = {
  isAvailable: () => Boolean(bridge()),

  scheduleAlarms(alarms: Alarm[]) {
    const native = bridge()
    if (native) return native.scheduleAlarm(JSON.stringify(alarms))
    writeFallbackAlarms(alarms)
    return 'browser-fallback'
  },

  cancelAlarm(id: string) {
    const native = bridge()
    if (native) return native.cancelAlarm(id)
    writeFallbackAlarms(readFallbackAlarms().filter((alarm) => alarm.id !== id))
    return 'browser-fallback'
  },

  requestExactAlarmPermission() {
    return bridge()?.requestExactAlarmPermission() ?? 'browser-fallback'
  },
}

const noEntries: TodayEntries = { glucose: [], stress: [], insulin: [], meal: [], activity: [] }

function toAlarm(reminder: Reminder, profile: Profile, m: Messages, today: TodayEntries): Alarm {
  const from = new Date()
  // Already logged, so the next one is tomorrow's.
  if (canSkipToday(reminder, today)) from.setHours(23, 59, 59, 999)
  return {
    id: reminder.id,
    type: reminder.type,
    tag: reminder.glucoseTag,
    route: `#${reminder.route}`,
    repeatDaily: true,
    quickLog: buildQuickLog(reminder, profile, m),
    title: m.app.name,
    body: interpolate(m.reminders.notificationBody, { label: m.reminders[reminder.id] }),
    triggerEpochMs: nextOccurrence(reminder.time, from),
  }
}

/**
 * Schedules every daily reminder. The Android app repeats them by itself; this
 * runs each time the app opens so they follow changes to the routine, and with
 * today's entries once those are known, to leave out what is already logged.
 */
export function syncReminders(profile: Profile, m: Messages, today = noEntries) {
  if (!profile.onboarding_completed) return
  const schedule = buildSchedule(profile)
  // Alarms repeat daily, so one that has left the routine has to be stopped.
  reminderIds.filter((id) => !schedule.some((reminder) => reminder.id === id)).forEach((id) => diacooNative.cancelAlarm(id))
  clearNotifications(schedule, today)
  diacooNative.scheduleAlarms(schedule.map((reminder) => toAlarm(reminder, profile, m, today)))
}

/** Updates only the reminders that a newly saved entry covers. */
export function clearAnsweredReminders(profile: Profile, m: Messages, entries: Partial<TodayEntries>) {
  if (!profile.onboarding_completed) return
  const today = { ...noEntries, ...entries }
  const answered = clearNotifications(buildSchedule(profile), today)
  if (answered.length > 0) diacooNative.scheduleAlarms(answered.map((reminder) => toAlarm(reminder, profile, m, today)))
}

/**
 * Takes away the notifications of reminders that are already answered, and with them
 * the number on the app's icon. This also stops their alarms, so those must be set again.
 */
function clearNotifications(schedule: Reminder[], today: TodayEntries) {
  if (!diacooNative.isAvailable()) return []
  const answered = schedule.filter((reminder) => isReminderDone(reminder, today))
  answered.forEach((reminder) => diacooNative.cancelAlarm(reminder.id))
  return answered
}

/** Removes every reminder of the signed-out user from this device. */
export function clearReminders() {
  reminderIds.forEach((id) => diacooNative.cancelAlarm(id))
  if (typeof window !== 'undefined') window.localStorage.removeItem(FALLBACK_ALARMS_KEY)
}

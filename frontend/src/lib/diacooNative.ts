import type { Messages } from '../i18n/messages'
import { interpolate } from '../i18n'
import type { Alarm, Profile } from '../types'
import { buildQuickLog } from './quickLog'
import { buildSchedule, nextOccurrence, reminderIds } from './schedule'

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

/**
 * Schedules every daily reminder. The Android app repeats them by itself; this
 * runs each time the app opens so they follow changes to the routine.
 */
export function syncReminders(profile: Profile, m: Messages) {
  if (!profile.onboarding_completed) return
  const alarms: Alarm[] = buildSchedule(profile).map((reminder) => ({
    id: reminder.id,
    type: reminder.type,
    tag: reminder.glucoseTag,
    route: `#${reminder.route}`,
    repeatDaily: true,
    quickLog: buildQuickLog(reminder, profile, m),
    title: m.app.name,
    body: interpolate(m.reminders.notificationBody, { label: m.reminders[reminder.id] }),
    triggerEpochMs: nextOccurrence(reminder.time),
  }))
  // Alarms repeat daily, so one that has left the routine has to be stopped.
  reminderIds.filter((id) => !alarms.some((alarm) => alarm.id === id)).forEach((id) => diacooNative.cancelAlarm(id))
  diacooNative.scheduleAlarms(alarms)
}

/** Removes every reminder of the signed-out user from this device. */
export function clearReminders() {
  reminderIds.forEach((id) => diacooNative.cancelAlarm(id))
  if (typeof window !== 'undefined') window.localStorage.removeItem(FALLBACK_ALARMS_KEY)
}

import type { Alarm, ProfileDraft } from '../types'

const FALLBACK_ALARMS_KEY = 'diacoo:fallback-alarms'

function hasBridge() {
  return typeof window !== 'undefined' && typeof window.DiacooNative !== 'undefined'
}

function encodePayload(payload: unknown) {
  return typeof payload === 'string' ? payload : JSON.stringify(payload)
}

function readFallbackAlarms(): Alarm[] {
  if (typeof window === 'undefined') {
    return []
  }

  const rawValue = window.localStorage.getItem(FALLBACK_ALARMS_KEY)
  return rawValue ? JSON.parse(rawValue) : []
}

function writeFallbackAlarms(alarms: Alarm[]) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(FALLBACK_ALARMS_KEY, JSON.stringify(alarms))
  }
}

function formatTime(timeText: string, minuteDelta = 0) {
  if (!timeText) {
    return ''
  }

  const [hours, minutes] = timeText.split(':').map(Number)
  const fullMinutes = hours * 60 + minutes + minuteDelta
  const normalizedMinutes = ((fullMinutes % 1440) + 1440) % 1440
  const nextHours = String(Math.floor(normalizedMinutes / 60)).padStart(2, '0')
  const nextMinutes = String(normalizedMinutes % 60).padStart(2, '0')
  return `${nextHours}:${nextMinutes}`
}

export function buildRecurringAlarmPreview(profile: ProfileDraft): Array<Required<Pick<Alarm, 'id' | 'type'>> & { label: string; time: string }> {
  return [
    { id: 'glucose_fasting', label: 'قند ناشتا', time: profile.wakeTime, type: 'glucose' },
    { id: 'glucose_after_breakfast', label: 'قند ۲ ساعت بعد صبحانه', time: formatTime(profile.breakfastTime, 120), type: 'glucose' },
    { id: 'stress_morning', label: 'ثبت استرس صبح', time: profile.morningStressTime, type: 'stress' },
    { id: 'glucose_before_lunch', label: 'قند قبل ناهار', time: formatTime(profile.lunchTime, -15), type: 'glucose' },
    { id: 'glucose_after_lunch', label: 'قند ۲ ساعت بعد ناهار', time: formatTime(profile.lunchTime, 120), type: 'glucose' },
    { id: 'stress_evening', label: 'ثبت استرس عصر', time: profile.eveningStressTime, type: 'stress' },
    { id: 'glucose_before_dinner', label: 'قند قبل شام', time: formatTime(profile.dinnerTime, -15), type: 'glucose' },
    { id: 'glucose_after_dinner', label: 'قند ۲ ساعت بعد شام', time: formatTime(profile.dinnerTime, 120), type: 'glucose' },
    { id: 'glucose_bedtime', label: 'قند قبل خواب', time: profile.sleepTime, type: 'glucose' },
    { id: 'lantus_daily', label: 'تزریق لنتوس', time: profile.lantusTime, type: 'insulin' },
  ]
}

export const diacooNative = {
  isAvailable() {
    return hasBridge()
  },

  scheduleAlarm(alarm: Alarm) {
    if (hasBridge()) {
      return window.DiacooNative!.scheduleAlarm(encodePayload(alarm))
    }

    const alarms = readFallbackAlarms()
    writeFallbackAlarms([...alarms, alarm])
    return 'browser-fallback'
  },

  scheduleAlarms(alarms: Alarm[]) {
    if (hasBridge()) {
      return window.DiacooNative!.scheduleAlarm(encodePayload(alarms))
    }

    writeFallbackAlarms(alarms)
    return 'browser-fallback'
  },

  cancelAlarm(id: string) {
    if (hasBridge()) {
      return window.DiacooNative!.cancelAlarm(id)
    }

    writeFallbackAlarms(readFallbackAlarms().filter((alarm) => alarm.id !== id))
    return 'browser-fallback'
  },

  rescheduleAlarm(alarm: Alarm) {
    const bridge = window.DiacooNative
    if (bridge && typeof bridge.rescheduleAlarm === 'function') {
      return bridge.rescheduleAlarm(encodePayload(alarm))
    }

    const alarms = readFallbackAlarms().map((item) =>
      item.id === alarm.id ? { ...item, ...alarm } : item,
    )
    writeFallbackAlarms(alarms)
    return 'browser-fallback'
  },

  showNotification(payload: { title: string; body: string }) {
    if (hasBridge()) {
      return window.DiacooNative!.showNotification(encodePayload(payload))
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(payload.title, { body: payload.body })
        return 'browser-notification'
      }
      Notification.requestPermission()
    }

    return 'browser-fallback'
  },

  requestExactAlarmPermission() {
    if (hasBridge()) {
      return window.DiacooNative!.requestExactAlarmPermission()
    }

    return 'browser-fallback'
  },
}

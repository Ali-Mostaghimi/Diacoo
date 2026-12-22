import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { makeProfile } from '../test/fixtures'
import type { Alarm } from '../types'
import { clearReminders, diacooNative, syncReminders } from './diacooNative'

const FALLBACK_KEY = 'diacoo:fallback-alarms'
type Native = NonNullable<typeof window.DiacooNative>

function installBridge() {
  const native = {
    scheduleAlarm: vi.fn<(payload: string) => string>(() => 'ok'),
    cancelAlarm: vi.fn<(id: string) => string>(() => 'ok'),
    requestExactAlarmPermission: vi.fn<() => string>(() => 'ok'),
  }
  window.DiacooNative = native as unknown as Native
  return native
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 5, 10, 12, 0))
})

afterEach(() => {
  vi.useRealTimers()
  delete window.DiacooNative
})

describe('syncReminders', () => {
  it('sends the Android app the next occurrence of every reminder, in the user language', () => {
    const native = installBridge()
    syncReminders(makeProfile({ language: 'en' }), messages.en)

    expect(native.scheduleAlarm).toHaveBeenCalledOnce()
    const alarms: Alarm[] = JSON.parse(native.scheduleAlarm.mock.calls[0][0])
    expect(alarms).toHaveLength(17)

    const fasting = alarms.find((alarm) => alarm.id === 'glucose_fasting')!
    expect(fasting).toMatchObject({ type: 'glucose', tag: 'fasting', title: messages.en.app.name })
    expect(fasting.body).toContain(messages.en.reminders.glucose_fasting)
    // 07:00 has passed at noon, so the next one is tomorrow morning.
    expect(new Date(fasting.triggerEpochMs!)).toEqual(new Date(2026, 5, 11, 7, 0))
    const evening = alarms.find((alarm) => alarm.id === 'stress_evening')!
    expect(new Date(evening.triggerEpochMs!)).toEqual(new Date(2026, 5, 10, 18, 30))
  })

  it('stops reminders that left the routine', () => {
    const native = installBridge()
    syncReminders(makeProfile({ novorapid_lunch_dose: null }), messages.fa)
    expect(native.cancelAlarm.mock.calls).toEqual([['novorapid_lunch']])
  })

  it('schedules nothing before onboarding is finished', () => {
    const native = installBridge()
    syncReminders(makeProfile({ onboarding_completed: false }), messages.fa)
    expect(native.scheduleAlarm).not.toHaveBeenCalled()
  })

  it('keeps alarms in localStorage when not running inside the Android app', () => {
    syncReminders(makeProfile(), messages.fa)
    expect(diacooNative.isAvailable()).toBe(false)
    expect(JSON.parse(window.localStorage.getItem(FALLBACK_KEY)!)).toHaveLength(17)
  })
})

describe('clearReminders', () => {
  it('cancels every reminder of the signed-out user on the device', () => {
    const native = installBridge()
    clearReminders()
    expect(native.cancelAlarm).toHaveBeenCalledTimes(17)
    expect(native.cancelAlarm).toHaveBeenCalledWith('lantus_daily')
  })

  it('removes the browser fallback alarms', () => {
    syncReminders(makeProfile(), messages.fa)
    clearReminders()
    expect(window.localStorage.getItem(FALLBACK_KEY)).toBeNull()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { makeProfile } from '../test/fixtures'
import type { Alarm, GlucoseReading, InsulinDose, Meal } from '../types'
import { clearAnsweredReminders, clearReminders, diacooNative, syncReminders } from './diacooNative'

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

describe('clearAnsweredReminders', () => {
  const lunch = { meal: 'lunch', time: '11:50' } as Meal

  it('takes away the notification of a logged entry and keeps its daily reminder', () => {
    const native = installBridge()
    vi.setSystemTime(new Date(2026, 5, 10, 13, 5))
    clearAnsweredReminders(makeProfile(), messages.fa, { meal: [lunch] })

    expect(native.cancelAlarm.mock.calls).toEqual([['meal_lunch']])
    const alarms: Alarm[] = JSON.parse(native.scheduleAlarm.mock.calls[0][0])
    expect(alarms).toHaveLength(1)
    expect(alarms[0]).toMatchObject({ id: 'meal_lunch', repeatDaily: true, triggerEpochMs: new Date(2026, 5, 11, 12, 55).getTime() })
    expect(native.cancelAlarm.mock.invocationCallOrder[0]).toBeLessThan(native.scheduleAlarm.mock.invocationCallOrder[0])
  })

  it('moves a reminder that is still ahead to tomorrow when its entry is already logged', () => {
    const native = installBridge()
    clearAnsweredReminders(makeProfile(), messages.fa, { meal: [lunch] })
    const alarms: Alarm[] = JSON.parse(native.scheduleAlarm.mock.calls[0][0])
    expect(alarms.map((alarm) => [alarm.id, new Date(alarm.triggerEpochMs!)])).toEqual([['meal_lunch', new Date(2026, 5, 11, 12, 55)]])
  })

  it('leaves reminders alone when nothing covers them', () => {
    const native = installBridge()
    clearAnsweredReminders(makeProfile(), messages.fa, { meal: [{ ...lunch, meal: 'snack' }] })
    expect(native.cancelAlarm).not.toHaveBeenCalled()
    expect(native.scheduleAlarm).not.toHaveBeenCalled()
  })
})

describe("syncReminders with today's entries", () => {
  const days = (entries: object) => {
    const native = installBridge()
    syncReminders(makeProfile(), messages.fa, { glucose: [], stress: [], insulin: [], meal: [], activity: [], ...entries })
    const alarms: Alarm[] = JSON.parse(native.scheduleAlarm.mock.calls[0][0])
    expect(alarms).toHaveLength(17)
    return Object.fromEntries(alarms.map((alarm) => [alarm.id, new Date(alarm.triggerEpochMs!).getDate()]))
  }

  it('skips today only for what is logged, and comes back when the entry is deleted', () => {
    expect(days({ meal: [{ meal: 'lunch', time: '11:50' }] })).toMatchObject({ meal_lunch: 11, glucose_before_lunch: 10, meal_dinner: 10 })
    expect(days({})).toMatchObject({ meal_lunch: 10 })
  })

  it('never skips an insulin reminder', () => {
    const insulin = [{ type: 'novorapid', time: '11:30' }, { type: 'lantus', time: '11:30' }] as InsulinDose[]
    expect(days({ insulin })).toMatchObject({ novorapid_lunch: 10, lantus_daily: 10 })
  })

  it("keeps tonight's reminder after a bedtime reading from last night", () => {
    expect(days({ glucose: [{ tag: 'bedtime', time: '00:20' }] as GlucoseReading[] })).toMatchObject({ glucose_bedtime: 10 })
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

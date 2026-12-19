import type { CurrentUser, Profile } from '../types'

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    wake_time: '07:00:00',
    sleep_time: '23:00:00',
    breakfast_time: '08:00:00',
    lunch_time: '13:00:00',
    dinner_time: '20:00:00',
    lantus_time: '22:00:00',
    morning_stress_time: '10:30:00',
    evening_stress_time: '18:30:00',
    lantus_dose: '18.0',
    novorapid_breakfast_dose: '6.0',
    novorapid_lunch_dose: '8.0',
    novorapid_dinner_dose: '7.0',
    timezone: 'Asia/Tehran',
    language: 'fa',
    onboarding_completed: true,
    ...overrides,
  } as Profile
}

export function makeUser(overrides: Partial<Profile> = {}): CurrentUser {
  return { id: 1, username: 'sara', first_name: 'Sara', last_name: '', email: '', profile: makeProfile(overrides) } as CurrentUser
}

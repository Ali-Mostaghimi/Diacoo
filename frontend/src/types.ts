import type { QuickLog } from './lib/quickLog'
import type { Language } from './store/useAppStore'

export type MainMeal = 'breakfast' | 'lunch' | 'dinner'

export type Profile = {
  wake_time: string | null
  sleep_time: string | null
  breakfast_time: string | null
  lunch_time: string | null
  dinner_time: string | null
  /** The average time of recently logged meals, for meals logged often enough. Read-only. */
  usual_meal_times?: Partial<Record<MainMeal, string>>
  lantus_time: string | null
  morning_stress_time: string | null
  evening_stress_time: string | null
  lantus_dose: string | null
  novorapid_breakfast_dose: string | null
  novorapid_lunch_dose: string | null
  novorapid_dinner_dose: string | null
  timezone: string
  language: Language
  onboarding_completed: boolean
}

export type CurrentUser = {
  id: number
  username: string
  first_name: string
  last_name: string
  email: string
  profile: Profile
}

type TimedEntry = { id: number; date: string; time: string }

export type GlucoseTag =
  | 'fasting' | 'after_breakfast' | 'before_lunch' | 'after_lunch'
  | 'before_dinner' | 'after_dinner' | 'bedtime'

export type GlucoseReading = TimedEntry & { value: number; tag: GlucoseTag; sleep_quality: number | null }
export type Meal = TimedEntry & { meal: 'breakfast' | 'lunch' | 'dinner' | 'snack'; carbs: number; image: string | null }
export type InsulinDose = TimedEntry & { type: 'novorapid' | 'lantus'; amount: string }
export type Activity = TimedEntry & { duration_minutes: number; intensity: 'low' | 'medium' | 'high' }
export type StressEntry = TimedEntry & {
  period: 'morning' | 'evening'
  mood: 'calm_energetic' | 'tired_unmotivated' | 'anxious_worried' | 'angry_upset' | 'afraid_panicked'
}

export type EntryByKind = {
  glucose: GlucoseReading
  meal: Meal
  insulin: InsulinDose
  activity: Activity
  stress: StressEntry
}

export type EntryKind = keyof EntryByKind

export type Alarm = {
  route?: string
  repeatDaily?: boolean
  quickLog?: QuickLog
  id: string
  type: EntryKind
  title?: string
  body?: string
  tag?: string
  triggerEpochMs?: number
  overrideScope?: 'today' | 'tomorrow'
}

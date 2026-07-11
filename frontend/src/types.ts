export type FormStatus = {
  loading: boolean
  message: string
  type: '' | 'success' | 'error'
}

export type ProfileDraft = {
  wakeTime: string
  sleepTime: string
  breakfastTime: string
  lunchTime: string
  dinnerTime: string
  lantusTime: string
  morningStressTime: string
  eveningStressTime: string
  lantusDose: string
  novorapidBreakfastDose: string
  novorapidLunchDose: string
  novorapidDinnerDose: string
  timezone: string
}

export type AlarmType = 'glucose' | 'stress' | 'insulin'

export type Alarm = {
  id: string
  type: AlarmType
  title?: string
  label?: string
  body?: string
  time?: string
  triggerEpochMs?: number
  overrideScope?: 'today' | 'tomorrow'
}

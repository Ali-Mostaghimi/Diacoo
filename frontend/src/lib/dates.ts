const pad = (value: number) => String(value).padStart(2, '0')

export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function todayIso() {
  return toIsoDate(new Date())
}

export function daysAgoIso(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return toIsoDate(date)
}

/** Current local time as HH:MM. */
export function nowTime() {
  const now = new Date()
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`
}

export function toMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function shiftTime(time: string, minuteDelta: number) {
  const total = (((toMinutes(time) + minuteDelta) % 1440) + 1440) % 1440
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`
}

/** Trims "HH:MM:SS" from the API to "HH:MM" for time inputs. */
export function shortTime(time: string | null | undefined, fallback = '') {
  return time ? time.slice(0, 5) : fallback
}

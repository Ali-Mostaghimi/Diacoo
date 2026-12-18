import { useI18n } from '../i18n'
import { glucoseRange } from '../lib/glucose'

export function RangeBadge({ value }: { value: number }) {
  const { m } = useI18n()
  const range = glucoseRange(value)
  return <span className={`range-badge ${range}`}>{m.range[range]}</span>
}

import { useState } from 'react'
import type { FormEvent } from 'react'
import type { FormStatus } from '../types'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { FormMessage } from '../components/FormMessage'
import { getApiError } from '../lib/api'
import { trackingApi } from '../lib/trackingApi'

const glucoseTags = [
  ['fasting', 'ناشتا'],
  ['after_breakfast', 'بعد صبحانه'],
  ['before_lunch', 'قبل ناهار'],
  ['after_lunch', 'بعد ناهار'],
  ['before_dinner', 'قبل شام'],
  ['after_dinner', 'بعد شام'],
  ['bedtime', 'قبل خواب'],
]

export function LogGlucosePage() {
  const [tag, setTag] = useState('fasting')
  const [quality, setQuality] = useState(4)
  const [value, setValue] = useState('')
  const [time, setTime] = useState('07:05')
  const [status, setStatus] = useState<FormStatus>({ loading: false, message: '', type: '' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ loading: true, message: '', type: '' })
    try {
      await trackingApi.glucose({ value: Number(value), time, tag, sleep_quality: tag === 'fasting' ? quality : null })
      setStatus({ loading: false, message: 'قند خون با موفقیت ثبت شد.', type: 'success' })
      setValue('')
    } catch (error) {
      setStatus({ loading: false, message: getApiError(error), type: 'error' })
    }
  }

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="glucose" title="ثبت قند خون" description="اندازه‌گیری جدید را وارد کن" />

      <form className="form-card fade-up delay-1" onSubmit={submit}>
        <label className="field-stack prominent-field">
          <span className="field-label">مقدار قند خون</span>
          <span className="value-input"><input required inputMode="numeric" min="40" max="500" type="number" placeholder="105" value={value} onChange={(event) => setValue(event.target.value)} /><span>mg/dL</span></span>
        </label>

        <div className="field-stack">
          <span className="field-label">زمان اندازه‌گیری</span>
          <span className="input-with-icon"><Icon name="clock" size={19} /><input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></span>
        </div>

        <div className="field-stack">
          <span className="field-label">این اندازه‌گیری مربوط به چه زمانی است؟</span>
          <div className="choice-grid compact">
            {glucoseTags.map(([value, label]) => (
              <button className={tag === value ? 'choice active' : 'choice'} key={value} type="button" onClick={() => setTag(value)}>{label}</button>
            ))}
          </div>
        </div>

        {tag === 'fasting' ? (
          <div className="quality-block">
            <div><Icon name="moon" size={20} /><span><strong>کیفیت خوابت چطور بود؟</strong><small>از خیلی بد تا خیلی خوب</small></span></div>
            <div className="number-scale">
              {[1, 2, 3, 4, 5].map((value) => (
                <button className={quality === value ? 'active' : ''} key={value} type="button" onClick={() => setQuality(value)}>{value}</button>
              ))}
            </div>
          </div>
        ) : null}

        <FormMessage status={status} />
        <button className="primary-button form-submit" disabled={status.loading}><Icon name="check" size={19} /> {status.loading ? 'در حال ثبت…' : 'ثبت قند خون'}</button>
      </form>
    </div>
  )
}

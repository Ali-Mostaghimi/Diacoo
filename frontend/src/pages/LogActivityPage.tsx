import { useState } from 'react'
import type { FormEvent } from 'react'
import type { FormStatus } from '../types'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { FormMessage } from '../components/FormMessage'
import { getApiError } from '../lib/api'
import { trackingApi } from '../lib/trackingApi'

export function LogActivityPage() {
  const [duration, setDuration] = useState(30)
  const [intensity, setIntensity] = useState('medium')
  const [time, setTime] = useState('17:30')
  const [status, setStatus] = useState<FormStatus>({ loading: false, message: '', type: '' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ loading: true, message: '', type: '' })
    try {
      await trackingApi.activity({ duration_minutes: duration, intensity, time })
      setStatus({ loading: false, message: 'فعالیت با موفقیت ثبت شد.', type: 'success' })
    } catch (error) {
      setStatus({ loading: false, message: getApiError(error), type: 'error' })
    }
  }

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="activity" title="ثبت فعالیت" description="فعالیت‌های بیشتر از ۱۵ دقیقه" tone="violet" />
      <form className="form-card fade-up delay-1" onSubmit={submit}>
        <div className="field-stack">
          <span className="field-label">مدت فعالیت</span>
          <div className="duration-value"><strong>{duration}</strong><span>دقیقه</span></div>
          <input className="range-input" type="range" min="15" max="120" step="5" value={duration} onChange={(event) => setDuration(Number(event.target.value))} />
          <div className="range-labels"><span>۱۵ دقیقه</span><span>۲ ساعت</span></div>
        </div>
        <div className="field-stack">
          <span className="field-label">شدت فعالیت</span>
          <div className="choice-grid three">
            {[['low', 'سبک'], ['medium', 'متوسط'], ['high', 'سنگین']].map(([value, label]) => (
              <button className={intensity === value ? 'choice active violet' : 'choice'} key={value} type="button" onClick={() => setIntensity(value)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="field-stack"><span className="field-label">زمان شروع</span><span className="input-with-icon"><Icon name="clock" size={19} /><input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></span></div>
        <FormMessage status={status} />
        <button className="primary-button form-submit violet-button" disabled={status.loading}><Icon name="check" size={19} /> {status.loading ? 'در حال ثبت…' : 'ثبت فعالیت'}</button>
      </form>
    </div>
  )
}

import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'

export function LogActivityPage() {
  const [duration, setDuration] = useState(30)
  const [intensity, setIntensity] = useState('medium')

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="activity" title="ثبت فعالیت" description="فعالیت‌های بیشتر از ۱۵ دقیقه" tone="violet" />
      <section className="form-card fade-up delay-1">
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
        <div className="field-stack"><span className="field-label">زمان شروع</span><span className="input-with-icon"><Icon name="clock" size={19} /><input type="time" defaultValue="17:30" /></span></div>
        <button className="primary-button form-submit violet-button" type="button"><Icon name="check" size={19} /> ثبت فعالیت</button>
      </section>
    </div>
  )
}

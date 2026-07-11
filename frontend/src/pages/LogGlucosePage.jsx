import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'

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

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="glucose" title="ثبت قند خون" description="اندازه‌گیری جدید را وارد کن" />

      <section className="form-card fade-up delay-1">
        <label className="field-stack prominent-field">
          <span className="field-label">مقدار قند خون</span>
          <span className="value-input"><input inputMode="numeric" min="40" max="500" type="number" placeholder="105" /><span>mg/dL</span></span>
        </label>

        <div className="field-stack">
          <span className="field-label">زمان اندازه‌گیری</span>
          <span className="input-with-icon"><Icon name="clock" size={19} /><input type="time" defaultValue="07:05" /></span>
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

        <button className="primary-button form-submit" type="button"><Icon name="check" size={19} /> ثبت قند خون</button>
      </section>
    </div>
  )
}

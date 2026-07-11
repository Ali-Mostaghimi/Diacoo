import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'

const moods = [
  ['calm_energetic', 'آرام و باانرژی', 'بدن و ذهنم آرام است'],
  ['tired_unmotivated', 'خسته و بی‌انگیزه', 'انرژی کمی دارم'],
  ['anxious_worried', 'مضطرب و نگران', 'ذهنم درگیر است'],
  ['angry_upset', 'عصبانی و برآشفته', 'احساس تنش می‌کنم'],
  ['afraid_panicked', 'ترسیده و وحشت‌زده', 'احساس امنیت ندارم'],
]

export function LogStressPage() {
  const [period, setPeriod] = useState('morning')
  const [mood, setMood] = useState('calm_energetic')

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="stress" title="حال روحی" description="همین لحظه چه احساسی داری؟" tone="rose" />
      <section className="form-card fade-up delay-1">
        <div className="field-stack">
          <span className="field-label">بازه امروز</span>
          <div className="choice-grid two"><button className={period === 'morning' ? 'choice active rose' : 'choice'} type="button" onClick={() => setPeriod('morning')}>صبح</button><button className={period === 'evening' ? 'choice active rose' : 'choice'} type="button" onClick={() => setPeriod('evening')}>عصر و شب</button></div>
        </div>
        <div className="field-stack">
          <span className="field-label">یک گزینه را انتخاب کن</span>
          <div className="mood-list">
            {moods.map(([value, label, description], index) => (
              <button className={mood === value ? 'mood-option active' : 'mood-option'} key={value} type="button" onClick={() => setMood(value)}>
                <span className={`mood-indicator level-${index + 1}`} />
                <span><strong>{label}</strong><small>{description}</small></span>
                <span className="radio-mark">{mood === value ? <span /> : null}</span>
              </button>
            ))}
          </div>
        </div>
        <button className="primary-button form-submit rose-button" type="button"><Icon name="check" size={19} /> ثبت حال روحی</button>
      </section>
    </div>
  )
}

import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'

export function LogInsulinPage() {
  const [type, setType] = useState('novorapid')
  const [dose, setDose] = useState(6)

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="insulin" title="ثبت انسولین" description="نوع و دوز تزریق را وارد کن" tone="blue" />
      <section className="form-card fade-up delay-1">
        <div className="field-stack">
          <span className="field-label">نوع انسولین</span>
          <div className="choice-grid two">
            <button className={type === 'novorapid' ? 'choice active blue' : 'choice'} type="button" onClick={() => setType('novorapid')}><strong>نوورپید</strong><small>سریع‌الاثر · بعد غذا</small></button>
            <button className={type === 'lantus' ? 'choice active blue' : 'choice'} type="button" onClick={() => setType('lantus')}><strong>لنتوس</strong><small>طولانی‌اثر · روزانه</small></button>
          </div>
        </div>

        <div className="field-stack">
          <span className="field-label">مقدار تزریق</span>
          <div className="dose-stepper">
            <button type="button" aria-label="افزایش" onClick={() => setDose(dose + 0.5)}><Icon name="plus" size={22} /></button>
            <div><strong>{dose}</strong><span>واحد</span></div>
            <button type="button" aria-label="کاهش" onClick={() => setDose(Math.max(0, dose - 0.5))}><Icon name="minus" size={22} /></button>
          </div>
        </div>

        <div className="field-stack"><span className="field-label">زمان تزریق</span><span className="input-with-icon"><Icon name="clock" size={19} /><input type="time" defaultValue="08:10" /></span></div>
        <button className="primary-button form-submit blue-button" type="button"><Icon name="check" size={19} /> ثبت انسولین</button>
      </section>
    </div>
  )
}

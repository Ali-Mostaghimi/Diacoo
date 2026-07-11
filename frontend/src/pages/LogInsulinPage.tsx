import { useState } from 'react'
import type { FormEvent } from 'react'
import type { FormStatus } from '../types'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { FormMessage } from '../components/FormMessage'
import { getApiError } from '../lib/api'
import { trackingApi } from '../lib/trackingApi'

export function LogInsulinPage() {
  const [type, setType] = useState('novorapid')
  const [dose, setDose] = useState(6)
  const [time, setTime] = useState('08:10')
  const [status, setStatus] = useState<FormStatus>({ loading: false, message: '', type: '' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ loading: true, message: '', type: '' })
    try {
      await trackingApi.insulin({ type, amount: dose, time })
      setStatus({ loading: false, message: 'انسولین با موفقیت ثبت شد.', type: 'success' })
    } catch (error) {
      setStatus({ loading: false, message: getApiError(error), type: 'error' })
    }
  }

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="insulin" title="ثبت انسولین" description="نوع و دوز تزریق را وارد کن" tone="blue" />
      <form className="form-card fade-up delay-1" onSubmit={submit}>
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

        <div className="field-stack"><span className="field-label">زمان تزریق</span><span className="input-with-icon"><Icon name="clock" size={19} /><input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></span></div>
        <FormMessage status={status} />
        <button className="primary-button form-submit blue-button" disabled={status.loading}><Icon name="check" size={19} /> {status.loading ? 'در حال ثبت…' : 'ثبت انسولین'}</button>
      </form>
    </div>
  )
}

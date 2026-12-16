import { useState } from 'react'
import type { FormEvent } from 'react'
import type { FormStatus } from '../types'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { FormMessage } from '../components/FormMessage'
import { getApiError } from '../lib/api'
import { trackingApi } from '../lib/trackingApi'

const meals = [['breakfast', 'صبحانه'], ['lunch', 'ناهار'], ['dinner', 'شام'], ['snack', 'میان‌وعده']]
const carbLabels = ['خیلی کم', 'کم', 'متوسط', 'زیاد', 'خیلی زیاد']

export function LogMealPage() {
  const [meal, setMeal] = useState('lunch')
  const [carbs, setCarbs] = useState(3)
  const [time, setTime] = useState('13:00')
  const [image, setImage] = useState<File | null>(null)
  const [status, setStatus] = useState<FormStatus>({ loading: false, message: '', type: '' })

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData()
    data.append('meal', meal)
    data.append('carbs', String(carbs))
    data.append('time', time)
    if (image) data.append('image', image)
    setStatus({ loading: true, message: '', type: '' })
    try {
      await trackingApi.meal(data)
      setStatus({ loading: false, message: 'وعده با موفقیت ثبت شد.', type: 'success' })
      setImage(null)
      form.reset()
    } catch (error) {
      setStatus({ loading: false, message: getApiError(error), type: 'error' })
    }
  }

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="meal" title="ثبت غذا" description="وعده‌ات را ساده و سریع ثبت کن" tone="orange" />

      <form className="form-card fade-up delay-1" onSubmit={submit}>
        <div className="field-stack">
          <span className="field-label">نوع وعده</span>
          <div className="choice-grid four">
            {meals.map(([value, label]) => (
              <button className={meal === value ? 'choice active orange' : 'choice'} key={value} type="button" onClick={() => setMeal(value)}>{label}</button>
            ))}
          </div>
        </div>

        <div className="field-stack">
          <span className="field-label">زمان وعده</span>
          <span className="input-with-icon"><Icon name="clock" size={19} /><input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></span>
        </div>

        <div className="field-stack carb-selector">
          <div className="range-heading"><span className="field-label">میزان کربوهیدرات</span><strong>{carbLabels[carbs - 1]}</strong></div>
          <div className="number-scale wide">
            {[1, 2, 3, 4, 5].map((value) => (
              <button className={carbs === value ? 'active orange' : ''} key={value} type="button" onClick={() => setCarbs(value)}>{value}</button>
            ))}
          </div>
        </div>

        <label className="photo-dropzone">
          <input required type="file" accept="image/*" onChange={(event) => setImage(event.target.files?.[0] || null)} />
          <span className="photo-icon"><Icon name="camera" size={25} /></span>
          <strong>عکس غذا را اضافه کن</strong>
          <small>برای ثبت دقیق‌تر وعده لازم است</small>
        </label>

        <div className="auto-reminder"><Icon name="bell" size={19} /><p><strong>یادآوری خودکار</strong><span>دو ساعت بعد از ثبت غذا، زمان اندازه‌گیری قند را یادآوری می‌کنیم.</span></p></div>
        <FormMessage status={status} />
        <button className="primary-button form-submit orange-button" disabled={status.loading}><Icon name="check" size={19} /> {status.loading ? 'در حال ثبت…' : 'ثبت وعده'}</button>
      </form>
    </div>
  )
}

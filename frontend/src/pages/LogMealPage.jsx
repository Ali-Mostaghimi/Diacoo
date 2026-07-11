import { useState } from 'react'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'

const meals = [['breakfast', 'صبحانه'], ['lunch', 'ناهار'], ['dinner', 'شام'], ['snack', 'میان‌وعده']]
const carbLabels = ['خیلی کم', 'کم', 'متوسط', 'زیاد', 'خیلی زیاد']

export function LogMealPage() {
  const [meal, setMeal] = useState('lunch')
  const [carbs, setCarbs] = useState(3)

  return (
    <div className="log-page space-y-5">
      <LogPageHeader icon="meal" title="ثبت غذا" description="وعده‌ات را ساده و سریع ثبت کن" tone="orange" />

      <section className="form-card fade-up delay-1">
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
          <span className="input-with-icon"><Icon name="clock" size={19} /><input type="time" defaultValue="13:00" /></span>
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
          <input type="file" accept="image/*" />
          <span className="photo-icon"><Icon name="camera" size={25} /></span>
          <strong>عکس غذا را اضافه کن</strong>
          <small>برای ثبت دقیق‌تر وعده لازم است</small>
        </label>

        <div className="auto-reminder"><Icon name="bell" size={19} /><p><strong>یادآوری خودکار</strong><span>دو ساعت بعد از ثبت غذا، زمان اندازه‌گیری قند را یادآوری می‌کنیم.</span></p></div>
        <button className="primary-button form-submit orange-button" type="button"><Icon name="check" size={19} /> ثبت وعده</button>
      </section>
    </div>
  )
}

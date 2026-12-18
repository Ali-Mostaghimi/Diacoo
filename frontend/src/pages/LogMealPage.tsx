import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton, TimeInput } from '../components/FormParts'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { useI18n } from '../i18n'
import { nowTime, shortTime, toMinutes } from '../lib/dates'
import { useEntryForm } from '../lib/useEntryForm'
import { useAppStore } from '../store/useAppStore'
import type { Meal } from '../types'

const mealTypes: Array<Meal['meal']> = ['breakfast', 'lunch', 'dinner', 'snack']

function suggestMeal(time: string): Meal['meal'] {
  const minutes = toMinutes(time)
  if (minutes >= 5 * 60 && minutes < 11 * 60) return 'breakfast'
  if (minutes >= 12 * 60 && minutes < 16 * 60) return 'lunch'
  if (minutes >= 19 * 60 && minutes < 23 * 60) return 'dinner'
  return 'snack'
}

/** Matches MAX_UPLOAD_MB on the server. */
const MAX_PHOTO_MB = 10

export function LogMealPage() {
  const { m, num, t } = useI18n()
  const showToast = useAppStore((state) => state.showToast)
  const [time, setTime] = useState(nowTime)
  const [meal, setMeal] = useState<Meal['meal']>(() => suggestMeal(nowTime()))
  const [carbs, setCarbs] = useState(3)
  const [image, setImage] = useState<File | null>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const form = useEntryForm('meal', (entry) => {
    setTime(shortTime(entry.time))
    setMeal(entry.meal)
    setCarbs(entry.carbs)
    setExistingImage(entry.image)
  })

  useEffect(() => {
    if (!image) return setPreview(null)
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  function pickImage(file: File | null) {
    if (file && file.size > MAX_PHOTO_MB * 1024 * 1024) {
      showToast(t(m.meal.photoTooLarge, { size: num(MAX_PHOTO_MB) }), 'error')
      return
    }
    setImage(file)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData()
    data.append('meal', meal)
    data.append('carbs', String(carbs))
    data.append('time', time)
    if (image) data.append('image', image)
    form.save(data, m.meal.saved)
  }

  const shownImage = preview ?? existingImage

  return (
    <div className="page-stack">
      <LogPageHeader icon="meal" title={form.editing ? m.meal.editTitle : m.meal.title} description={m.meal.subtitle} tone="orange" />

      {form.loading ? <LoadingCard /> : (
        <form className="form-card fade-up delay-1" onSubmit={submit}>
          <ChoiceGroup
            label={m.meal.type}
            columns="four"
            tone="orange"
            value={meal}
            onChange={setMeal}
            options={mealTypes.map((option) => ({ value: option, label: m.meal.types[option] }))}
          />

          <TimeInput label={m.common.time} value={time} onChange={setTime} />

          <div className="field-stack">
            <div className="range-heading"><span className="field-label">{m.meal.carbs}</span><strong>{m.meal.carbLevels[carbs - 1]}</strong></div>
            <div className="number-scale orange" role="radiogroup" aria-label={m.meal.carbs}>
              {[1, 2, 3, 4, 5].map((option) => (
                <button className={carbs === option ? 'active' : ''} key={option} type="button" role="radio" aria-checked={carbs === option} onClick={() => setCarbs(option)}>
                  {num(option, 0)}
                </button>
              ))}
            </div>
          </div>

          <label className={`photo-dropzone${shownImage ? ' has-image' : ''}`}>
            <input required={!form.editing} type="file" accept="image/*" onChange={(event) => pickImage(event.target.files?.[0] || null)} />
            {shownImage ? <img src={shownImage} alt="" /> : <span className="photo-icon"><Icon name="camera" size={25} /></span>}
            <strong>{preview ? m.meal.photoChange : existingImage ? m.meal.photoKeep : m.meal.photo}</strong>
            {!shownImage ? <small>{m.meal.photoHint}</small> : null}
          </label>

          <div className="info-note"><Icon name="bell" size={19} /><span>{m.meal.reminder}</span></div>
          <FormError message={form.error} />
          <SubmitButton saving={form.saving} tone="orange-button">{m.meal.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

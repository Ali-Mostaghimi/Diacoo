import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton, TimeInput } from '../components/FormParts'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { useI18n } from '../i18n'
import { nowTime, shortTime, toMinutes } from '../lib/dates'
import { shrinkPhoto } from '../lib/photo'
import { MEAL_LEAD_MINUTES, usualMealTime } from '../lib/schedule'
import { useEntryForm } from '../lib/useEntryForm'
import { useAppStore } from '../store/useAppStore'
import type { Meal, Profile } from '../types'

const mealTypes: Array<Meal['meal']> = ['breakfast', 'lunch', 'dinner', 'snack']

function suggestMeal(time: string): Meal['meal'] {
  const minutes = toMinutes(time)
  if (minutes >= 5 * 60 && minutes < 11 * 60) return 'breakfast'
  if (minutes >= 12 * 60 && minutes < 16 * 60) return 'lunch'
  if (minutes >= 19 * 60 && minutes < 23 * 60) return 'dinner'
  return 'snack'
}

/**
 * Now, or the usual meal time when the form is opened from the reminder just before it.
 * Saving the earlier time would pull the average, and so the reminder, earlier every day.
 */
function startTime(meal: string | null, profile?: Profile) {
  const now = nowTime()
  if (!profile || (meal !== 'breakfast' && meal !== 'lunch' && meal !== 'dinner')) return now
  const usual = usualMealTime(profile, meal)
  const minutesLeft = toMinutes(usual) - toMinutes(now)
  return minutesLeft > 0 && minutesLeft <= MEAL_LEAD_MINUTES ? usual : now
}

/** Matches MAX_UPLOAD_MB on the server. */
const MAX_PHOTO_MB = 10

export function LogMealPage() {
  const { m, num, t } = useI18n()
  const showToast = useAppStore((state) => state.showToast)
  const [params] = useSearchParams()
  const [time, setTime] = useState(() => startTime(params.get('meal'), useAppStore.getState().user?.profile))
  const [meal, setMeal] = useState<Meal['meal']>(() => mealTypes.find((type) => type === params.get('meal')) ?? suggestMeal(nowTime()))
  const [carbs, setCarbs] = useState(3)
  const [image, setImage] = useState<File | null>(null)
  const [existingImage, setExistingImage] = useState<string | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [photoMissing, setPhotoMissing] = useState(false)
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

  async function pickImage(input: HTMLInputElement) {
    const picked = input.files?.[0]
    // Lets the same photo be picked again later.
    input.value = ''
    // Backing out of the camera or the gallery keeps the current photo.
    if (!picked) return
    const file = await shrinkPhoto(picked)
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      showToast(t(m.meal.photoTooLarge, { size: num(MAX_PHOTO_MB) }), 'error')
      return
    }
    setImage(file)
    setPhotoMissing(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!image && !form.editing) return setPhotoMissing(true)
    form.save({ meal, carbs, time, ...(image ? { image } : {}) }, m.meal.saved)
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

          <div className={`photo-dropzone${shownImage ? ' has-image' : ''}`} role="group" aria-label={m.meal.photo}>
            {shownImage ? <img src={shownImage} alt="" /> : <span className="photo-icon"><Icon name="camera" size={25} /></span>}
            <strong>{preview ? m.meal.photoChange : existingImage ? m.meal.photoKeep : m.meal.photo}</strong>
            {!shownImage ? <small>{m.meal.photoHint}</small> : null}
            <div className="photo-sources">
              <label className="photo-source">
                <input type="file" accept="image/*" capture="environment" onChange={(event) => pickImage(event.target)} />
                <Icon name="camera" size={19} /> {m.meal.takePhoto}
              </label>
              <label className="photo-source">
                <input type="file" accept="image/*" onChange={(event) => pickImage(event.target)} />
                <Icon name="image" size={19} /> {m.meal.fromGallery}
              </label>
            </div>
          </div>

          <div className="info-note"><Icon name="bell" size={19} /><span>{m.meal.reminder}</span></div>
          <FormError message={photoMissing ? m.meal.photoMissing : form.error} />
          <SubmitButton saving={form.saving} tone="orange-button">{m.meal.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

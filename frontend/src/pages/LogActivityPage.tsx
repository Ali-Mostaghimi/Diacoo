import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton, TimeInput } from '../components/FormParts'
import { LogPageHeader } from '../components/LogPageHeader'
import { useI18n } from '../i18n'
import { nowTime, shiftTime, shortTime } from '../lib/dates'
import { useEntryForm } from '../lib/useEntryForm'
import type { Activity } from '../types'

export function LogActivityPage() {
  const { m, num } = useI18n()
  const [duration, setDuration] = useState(30)
  const [intensity, setIntensity] = useState<Activity['intensity']>('medium')
  const [time, setTime] = useState(() => shiftTime(nowTime(), -30))
  const form = useEntryForm('activity', (entry) => {
    setDuration(entry.duration_minutes)
    setIntensity(entry.intensity)
    setTime(shortTime(entry.time))
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    form.save({ duration_minutes: duration, intensity, time }, m.activity.saved)
  }

  return (
    <div className="page-stack">
      <LogPageHeader icon="activity" title={form.editing ? m.activity.editTitle : m.activity.title} description={m.activity.subtitle} tone="violet" />
      {form.loading ? <LoadingCard /> : (
        <form className="form-card fade-up delay-1" onSubmit={submit}>
          <div className="field-stack">
            <span className="field-label">{m.activity.duration}</span>
            <div className="duration-value"><strong>{num(duration, 0)}</strong><span>{m.common.minutes}</span></div>
            <input className="range-input" type="range" min="15" max="120" step="5" aria-label={m.activity.duration} value={duration} onChange={(event) => setDuration(Number(event.target.value))} />
            <div className="range-labels"><span>{m.activity.min}</span><span>{m.activity.max}</span></div>
          </div>
          <ChoiceGroup
            label={m.activity.intensity}
            columns="three"
            tone="violet"
            value={intensity}
            onChange={setIntensity}
            options={(['low', 'medium', 'high'] as const).map((option) => ({ value: option, label: m.activity.levels[option] }))}
          />
          <TimeInput label={m.activity.start} value={time} onChange={setTime} />
          <FormError message={form.error} />
          <SubmitButton saving={form.saving} tone="violet-button">{m.activity.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

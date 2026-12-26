import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton, TimeInput } from '../components/FormParts'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { useI18n } from '../i18n'
import { nowTime, shortTime, toMinutes } from '../lib/dates'
import { useEntryForm } from '../lib/useEntryForm'
import { useAppStore } from '../store/useAppStore'
import type { InsulinDose, Profile } from '../types'

/** The user's usual dose for this insulin, for the reminded meal or else at this time of day, from their routine. */
function usualDose(profile: Profile, type: InsulinDose['type'], time: string, meal: string | null) {
  if (type === 'lantus') return profile.lantus_dose
  if (meal === 'breakfast' || meal === 'lunch' || meal === 'dinner') return profile[`novorapid_${meal}_dose`]
  const minutes = toMinutes(time)
  if (minutes < 11 * 60) return profile.novorapid_breakfast_dose
  if (minutes < 17 * 60) return profile.novorapid_lunch_dose
  return profile.novorapid_dinner_dose
}

export function LogInsulinPage() {
  const { m } = useI18n()
  const profile = useAppStore((state) => state.user!.profile)
  const [params] = useSearchParams()
  const [time, setTime] = useState(nowTime)
  // New entries start from the ?type= link and the routine's usual dose.
  const [type, setType] = useState<InsulinDose['type']>(() => (params.get('type') === 'lantus' ? 'lantus' : 'novorapid'))
  const [dose, setDose] = useState(() => {
    const usual = usualDose(profile, type, nowTime(), params.get('meal'))
    return usual ? String(Number(usual)) : ''
  })
  const form = useEntryForm('insulin', (entry) => {
    setTime(shortTime(entry.time))
    setType(entry.type)
    setDose(String(Number(entry.amount)))
  })

  function changeType(next: InsulinDose['type']) {
    setType(next)
    if (!form.editing) {
      const usual = usualDose(profile, next, time, params.get('meal'))
      if (usual) setDose(String(Number(usual)))
    }
  }

  const step = (delta: number) => setDose(String(Math.max(0, (Number(dose) || 0) + delta)))

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    form.save({ type, amount: dose, time }, m.insulin.saved)
  }

  return (
    <div className="page-stack">
      <LogPageHeader icon="insulin" title={form.editing ? m.insulin.editTitle : m.insulin.title} description={m.insulin.subtitle} tone="blue" />
      {form.loading ? <LoadingCard /> : (
        <form className="form-card fade-up delay-1" onSubmit={submit}>
          <ChoiceGroup
            label={m.insulin.type}
            columns="two"
            tone="blue"
            value={type}
            onChange={changeType}
            options={(['novorapid', 'lantus'] as const).map((option) => ({
              value: option,
              label: <><strong>{m.insulin.types[option]}</strong><small>{m.insulin.hints[option]}</small></>,
            }))}
          />

          <div className="field-stack">
            <span className="field-label">{m.insulin.dose}</span>
            <div className="dose-stepper">
              <button type="button" aria-label={m.insulin.decrease} onClick={() => step(-0.5)}><Icon name="minus" size={22} /></button>
              <label>
                <input required type="number" inputMode="decimal" min="0.5" max="100" step="0.5" dir="ltr" placeholder="0" aria-label={m.insulin.dose} value={dose} onChange={(event) => setDose(event.target.value)} />
                <span>{m.common.unit}</span>
              </label>
              <button type="button" aria-label={m.insulin.increase} onClick={() => step(0.5)}><Icon name="plus" size={22} /></button>
            </div>
          </div>

          <TimeInput label={m.common.time} value={time} onChange={setTime} />
          <FormError message={form.error} />
          <SubmitButton saving={form.saving} tone="blue-button">{m.insulin.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

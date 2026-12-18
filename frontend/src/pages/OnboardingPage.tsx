import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { useI18n } from '../i18n'
import { getApiError } from '../lib/api'
import { shortTime } from '../lib/dates'
import { syncReminders, diacooNative } from '../lib/diacooNative'
import { buildSchedule } from '../lib/schedule'
import { accountApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import type { Profile } from '../types'

type Draft = Record<
  | 'wake_time' | 'sleep_time' | 'breakfast_time' | 'lunch_time' | 'dinner_time' | 'lantus_time'
  | 'morning_stress_time' | 'evening_stress_time'
  | 'lantus_dose' | 'novorapid_breakfast_dose' | 'novorapid_lunch_dose' | 'novorapid_dinner_dose',
  string
>

const defaults: Draft = {
  wake_time: '07:00', sleep_time: '23:00', breakfast_time: '08:00', lunch_time: '13:00', dinner_time: '20:00',
  lantus_time: '22:00', morning_stress_time: '10:30', evening_stress_time: '18:30',
  lantus_dose: '', novorapid_breakfast_dose: '', novorapid_lunch_dose: '', novorapid_dinner_dose: '',
}

function draftFrom(profile: Profile): Draft {
  const draft = { ...defaults }
  for (const key of Object.keys(defaults) as Array<keyof Draft>) {
    const value = profile[key]
    if (value) draft[key] = key.endsWith('_time') ? shortTime(value) : String(Number(value))
  }
  return draft
}

export function OnboardingPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const editing = params.get('edit') === '1'
  const { m, time } = useI18n()
  const user = useAppStore((state) => state.user)!
  const setUser = useAppStore((state) => state.setUser)
  const showToast = useAppStore((state) => state.showToast)
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<Draft>(() => draftFrom(user.profile))
  const [status, setStatus] = useState({ loading: false, error: '' })
  const steps = m.onboarding.steps
  const set = (key: keyof Draft) => (value: string) => setDraft({ ...draft, [key]: value })
  const preview = buildSchedule({ ...user.profile, ...draft })

  async function finish() {
    setStatus({ loading: true, error: '' })
    const doses = ['lantus_dose', 'novorapid_breakfast_dose', 'novorapid_lunch_dose', 'novorapid_dinner_dose'] as const
    const payload: Partial<Profile> = { ...draft, onboarding_completed: true }
    doses.forEach((key) => { payload[key] = draft[key] === '' ? null : draft[key] })
    try {
      const profile = await accountApi.updateProfile(payload)
      setUser({ ...user, profile })
      diacooNative.requestExactAlarmPermission()
      syncReminders(profile, m)
      if (editing) {
        showToast(m.onboarding.saved)
        navigate(-1)
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (error) {
      setStatus({ loading: false, error: getApiError(error) })
    }
  }

  function goBack() {
    if (step > 0) setStep(step - 1)
    else if (editing) navigate(-1)
  }

  return (
    <div className="onboarding-page fade-up">
      <header className="onboarding-header">
        <button type="button" aria-label={m.common.back} onClick={goBack} disabled={step === 0 && !editing}>
          <Icon name="back" size={20} />
        </button>
        <ol className="onboarding-progress">
          {steps.map((label, index) => (
            <li className={index <= step ? 'active' : ''} key={label} aria-current={index === step ? 'step' : undefined}>
              <span>{index < step ? <Icon name="check" size={13} /> : index + 1}</span>
              <small>{label}</small>
            </li>
          ))}
        </ol>
      </header>

      {step === 0 ? (
        <div className="onboarding-content" key="sleep">
          <div className="step-illustration tone-blue"><Icon name="moon" size={29} /></div>
          <div className="step-copy"><h1>{m.onboarding.sleepTitle}</h1><p>{m.onboarding.sleepBody}</p></div>
          <div className="form-grid two-column">
            <TimeField label={m.onboarding.wake} value={draft.wake_time} onChange={set('wake_time')} />
            <TimeField label={m.onboarding.sleep} value={draft.sleep_time} onChange={set('sleep_time')} />
          </div>
          <div className="info-note"><Icon name="bell" size={19} /><span>{m.onboarding.changeLater}</span></div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="onboarding-content" key="meals">
          <div className="step-illustration tone-orange"><Icon name="meal" size={29} /></div>
          <div className="step-copy"><h1>{m.onboarding.mealsTitle}</h1><p>{m.onboarding.mealsBody}</p></div>
          <div className="form-grid two-column">
            <TimeField label={m.onboarding.breakfast} value={draft.breakfast_time} onChange={set('breakfast_time')} />
            <TimeField label={m.onboarding.lunch} value={draft.lunch_time} onChange={set('lunch_time')} />
            <TimeField label={m.onboarding.dinner} value={draft.dinner_time} onChange={set('dinner_time')} />
            <TimeField label={m.onboarding.morningStress} value={draft.morning_stress_time} onChange={set('morning_stress_time')} />
            <TimeField label={m.onboarding.eveningStress} value={draft.evening_stress_time} onChange={set('evening_stress_time')} />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="onboarding-content" key="insulin">
          <div className="step-illustration tone-green"><Icon name="insulin" size={29} /></div>
          <div className="step-copy"><h1>{m.onboarding.insulinTitle}</h1><p>{m.onboarding.insulinBody}</p></div>
          <TimeField label={m.onboarding.lantusTime} value={draft.lantus_time} onChange={set('lantus_time')} />
          <div className="form-grid two-column">
            <DoseField label={m.onboarding.lantusDose} unit={m.common.unit} value={draft.lantus_dose} onChange={set('lantus_dose')} />
            <DoseField label={m.onboarding.novorapidBreakfast} unit={m.common.unit} value={draft.novorapid_breakfast_dose} onChange={set('novorapid_breakfast_dose')} />
            <DoseField label={m.onboarding.novorapidLunch} unit={m.common.unit} value={draft.novorapid_lunch_dose} onChange={set('novorapid_lunch_dose')} />
            <DoseField label={m.onboarding.novorapidDinner} unit={m.common.unit} value={draft.novorapid_dinner_dose} onChange={set('novorapid_dinner_dose')} />
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="onboarding-content" key="review">
          <div className="step-illustration tone-green"><Icon name="check" size={30} /></div>
          <div className="step-copy"><h1>{m.onboarding.reviewTitle}</h1><p>{m.onboarding.reviewBody}</p></div>
          <ul className="schedule-preview">
            {preview.map((reminder) => (
              <li key={reminder.id}>
                <span className={`schedule-dot ${reminder.type}`} />
                <p>{m.reminders[reminder.id]}</p>
                <strong>{time(reminder.time)}</strong>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <footer className="onboarding-footer">
        {status.error ? <p className="form-message error" role="alert">{status.error}</p> : null}
        <button
          className="primary-button"
          disabled={status.loading}
          type="button"
          onClick={() => (step === steps.length - 1 ? finish() : setStep(step + 1))}
        >
          {status.loading ? m.common.saving : step < steps.length - 1 ? m.common.continue : editing ? m.onboarding.saveChanges : m.onboarding.finish}
          <Icon name="forward" size={19} />
        </button>
      </footer>
    </div>
  )
}

type FieldProps = { label: string; value: string; onChange: (value: string) => void }

function TimeField({ label, value, onChange }: FieldProps) {
  return (
    <label className="field-stack">
      <span className="field-label">{label}</span>
      <span className="input-with-icon"><input type="time" required value={value} onChange={(event) => onChange(event.target.value)} /></span>
    </label>
  )
}

function DoseField({ label, unit, value, onChange }: FieldProps & { unit: string }) {
  return (
    <label className="field-stack">
      <span className="field-label">{label}</span>
      <span className="unit-input">
        <input type="number" inputMode="decimal" min="0" step="0.5" dir="ltr" value={value} onChange={(event) => onChange(event.target.value)} />
        <span>{unit}</span>
      </span>
    </label>
  )
}

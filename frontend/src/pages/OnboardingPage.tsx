import { useState } from 'react'
import type { FormStatus, ProfileDraft } from '../types'
import { useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { buildRecurringAlarmPreview, diacooNative } from '../lib/diacooNative'
import { useAppStore } from '../store/useAppStore'
import { getApiError } from '../lib/api'
import { trackingApi } from '../lib/trackingApi'
import { FormMessage } from '../components/FormMessage'

const steps = [
  { title: 'خواب و بیداری', short: 'خواب' },
  { title: 'وعده‌های روزانه', short: 'وعده‌ها' },
  { title: 'برنامه انسولین', short: 'انسولین' },
  { title: 'مرور برنامه', short: 'مرور' },
]

const mealFields: Array<{ key: keyof ProfileDraft; label: string; helper: string }> = [
  { key: 'breakfastTime', label: 'صبحانه', helper: 'زمان معمول صبحانه' },
  { key: 'lunchTime', label: 'ناهار', helper: 'زمان معمول ناهار' },
  { key: 'dinnerTime', label: 'شام', helper: 'زمان معمول شام' },
  { key: 'morningStressTime', label: 'حال روحی صبح', helper: 'پیشنهاد: قبل از ظهر' },
  { key: 'eveningStressTime', label: 'حال روحی عصر', helper: 'پیشنهاد: نزدیک شب' },
]

const doseFields: Array<{ key: keyof ProfileDraft; label: string }> = [
  { key: 'lantusDose', label: 'دوز معمول لنتوس' },
  { key: 'novorapidBreakfastDose', label: 'نوورپید صبحانه' },
  { key: 'novorapidLunchDose', label: 'نوورپید ناهار' },
  { key: 'novorapidDinnerDose', label: 'نوورپید شام' },
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const profileDraft = useAppStore((state) => state.profileDraft)
  const setBridgeStatus = useAppStore((state) => state.setBridgeStatus)
  const setProfileField = useAppStore((state) => state.setProfileField)
  const [status, setStatus] = useState<FormStatus>({ loading: false, message: '', type: '' })
  const alarmPreview = buildRecurringAlarmPreview(profileDraft)

  async function finishOnboarding() {
    setStatus({ loading: true, message: '', type: '' })
    const profile = {
      wake_time: profileDraft.wakeTime,
      sleep_time: profileDraft.sleepTime,
      breakfast_time: profileDraft.breakfastTime,
      lunch_time: profileDraft.lunchTime,
      dinner_time: profileDraft.dinnerTime,
      lantus_time: profileDraft.lantusTime,
      morning_stress_time: profileDraft.morningStressTime,
      evening_stress_time: profileDraft.eveningStressTime,
      lantus_dose: profileDraft.lantusDose,
      novorapid_breakfast_dose: profileDraft.novorapidBreakfastDose,
      novorapid_lunch_dose: profileDraft.novorapidLunchDose,
      novorapid_dinner_dose: profileDraft.novorapidDinnerDose,
      timezone: profileDraft.timezone,
      onboarding_completed: true,
    }
    try {
      await trackingApi.profile(profile)
    } catch (error) {
      setStatus({ loading: false, message: getApiError(error), type: 'error' })
      return
    }
    const alarms = alarmPreview.map((alarm, index) => ({
      id: alarm.id,
      type: alarm.type,
      title: `یادآوری ${alarm.label}`,
      body: `زمان یادآوری ${alarm.time}`,
      triggerEpochMs: Date.now() + (index + 1) * 60000,
    }))

    diacooNative.requestExactAlarmPermission()
    diacooNative.scheduleAlarms(alarms)
    setBridgeStatus(diacooNative.isAvailable() ? 'android-bridge' : 'browser-fallback')
    navigate('/dashboard')
  }

  function renderStep() {
    if (step === 0) {
      return (
        <div className="onboarding-content">
          <div className="step-illustration tone-blue"><Icon name="moon" size={29} /></div>
          <div className="step-copy">
            <h1>معمولاً چه ساعتی می‌خوابی؟</h1>
            <p>برای یادآوری قند ناشتا و قبل خواب، زمان تقریبی کافی است.</p>
          </div>
          <div className="form-grid two-column">
            <TimeField label="ساعت بیدار شدن" value={profileDraft.wakeTime} onChange={(value) => setProfileField('wakeTime', value)} />
            <TimeField label="ساعت خواب" value={profileDraft.sleepTime} onChange={(value) => setProfileField('sleepTime', value)} />
          </div>
          <div className="info-note"><Icon name="bell" size={19} /><span>می‌تونی ساعت‌های امروز یا فردا را هر زمان خواستی تغییر بدی.</span></div>
        </div>
      )
    }

    if (step === 1) {
      return (
        <div className="onboarding-content">
          <div className="step-illustration tone-orange"><Icon name="meal" size={29} /></div>
          <div className="step-copy">
            <h1>وعده‌های روزانه‌ات چه ساعتیه؟</h1>
            <p>دیاکو یادآوری‌های قبل و بعد غذا را بر اساس این زمان‌ها می‌چیند.</p>
          </div>
          <div className="form-grid two-column">
            {mealFields.map((field) => (
              <TimeField
                key={field.key}
                label={field.label}
                helper={field.helper}
                value={profileDraft[field.key]}
                onChange={(value) => setProfileField(field.key, value)}
              />
            ))}
          </div>
        </div>
      )
    }

    if (step === 2) {
      return (
        <div className="onboarding-content">
          <div className="step-illustration tone-green"><Icon name="insulin" size={29} /></div>
          <div className="step-copy">
            <h1>برنامه انسولین را تنظیم کن</h1>
            <p>نوورپید بعد از وعده‌های اصلی و لنتوس در ساعت ثابت یادآوری می‌شود.</p>
          </div>
          <TimeField label="ساعت تزریق لنتوس" value={profileDraft.lantusTime} onChange={(value) => setProfileField('lantusTime', value)} />
          <div className="form-grid two-column">
            {doseFields.map((field) => (
              <NumberField
                key={field.key}
                label={field.label}
                value={profileDraft[field.key]}
                onChange={(value) => setProfileField(field.key, value)}
              />
            ))}
          </div>
        </div>
      )
    }

    return (
      <div className="onboarding-content">
        <div className="step-illustration tone-green"><Icon name="check" size={30} /></div>
        <div className="step-copy">
          <h1>همه‌چیز آماده است</h1>
          <p>این برنامه روزانه ذخیره می‌شود و بعداً برای امروز یا فردا قابل تغییر است.</p>
        </div>
        <div className="schedule-preview">
          {alarmPreview.slice(0, 6).map((alarm) => (
            <div key={alarm.id}>
              <span className={`schedule-dot ${alarm.type}`} />
              <p>{alarm.label}</p>
              <strong>{alarm.time}</strong>
            </div>
          ))}
          <div className="more-alarms"><span>+{alarmPreview.length - 6}</span><p>یادآوری دیگر هم تنظیم می‌شود</p></div>
        </div>
      </div>
    )
  }

  return (
    <div className="onboarding-page fade-up">
      <header className="onboarding-header">
        <button type="button" aria-label="بازگشت" onClick={() => step === 0 ? navigate('/') : setStep(step - 1)}>
          <Icon name="chevronRight" size={21} />
        </button>
        <div className="onboarding-progress">
          {steps.map((item, index) => (
            <div className={index <= step ? 'active' : ''} key={item.short}>
              <span>{index < step ? <Icon name="check" size={13} /> : index + 1}</span>
              <small>{item.short}</small>
            </div>
          ))}
        </div>
        <span className="step-counter">{step + 1}/{steps.length}</span>
      </header>

      {renderStep()}

      <footer className="onboarding-footer">
        <FormMessage status={status} />
        <button className="primary-button" disabled={status.loading} type="button" onClick={() => step === steps.length - 1 ? finishOnboarding() : setStep(step + 1)}>
          {status.loading ? 'در حال ذخیره…' : step === steps.length - 1 ? 'ذخیره و شروع' : 'ادامه'}
          <Icon name="chevronLeft" size={19} />
        </button>
      </footer>
    </div>
  )
}

type FieldProps = { label: string; helper?: string; value: string; onChange: (value: string) => void }

function TimeField({ label, helper, value, onChange }: FieldProps) {
  return (
    <label className="field-stack">
      <span className="field-label">{label}</span>
      <span className="input-with-icon"><Icon name="clock" size={19} /><input type="time" value={value} onChange={(event) => onChange(event.target.value)} /></span>
      {helper ? <small className="field-helper">{helper}</small> : null}
    </label>
  )
}

function NumberField({ label, value, onChange }: Omit<FieldProps, 'helper'>) {
  return (
    <label className="field-stack">
      <span className="field-label">{label}</span>
      <span className="unit-input"><input type="number" min="0" step="0.5" value={value} onChange={(event) => onChange(event.target.value)} /><span>واحد</span></span>
    </label>
  )
}

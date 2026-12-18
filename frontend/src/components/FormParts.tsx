import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { Icon } from './Icon'

export function TimeInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="field-stack">
      <span className="field-label">{label}</span>
      <span className="input-with-icon">
        <input required type="time" value={value} onChange={(event) => onChange(event.target.value)} />
      </span>
    </label>
  )
}

export function FormError({ message }: { message: string }) {
  return message ? <p className="form-message error" role="alert">{message}</p> : null
}

export function SubmitButton({ saving, tone = '', children }: { saving: boolean; tone?: string; children: ReactNode }) {
  const { m } = useI18n()
  return (
    <button className={`primary-button form-submit ${tone}`} disabled={saving}>
      <Icon name="check" size={19} /> {saving ? m.common.saving : children}
    </button>
  )
}

type ChoiceProps<T extends string> = {
  options: Array<{ value: T; label: ReactNode }>
  value: T
  onChange: (value: T) => void
  columns: 'two' | 'three' | 'four' | 'compact'
  tone?: string
  label: string
}

export function ChoiceGroup<T extends string>({ options, value, onChange, columns, tone = '', label }: ChoiceProps<T>) {
  return (
    <div className="field-stack">
      <span className="field-label">{label}</span>
      <div className={`choice-grid ${columns}`} role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            className={value === option.value ? `choice active ${tone}` : 'choice'}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function LoadingCard() {
  const { m } = useI18n()
  return <div className="form-card center-state"><span className="spinner" aria-label={m.common.loading} /></div>
}

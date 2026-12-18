import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton } from '../components/FormParts'
import { LogPageHeader } from '../components/LogPageHeader'
import { useI18n } from '../i18n'
import { nowTime, shortTime } from '../lib/dates'
import { useEntryForm } from '../lib/useEntryForm'
import type { StressEntry } from '../types'

const moods: Array<StressEntry['mood']> = ['calm_energetic', 'tired_unmotivated', 'anxious_worried', 'angry_upset', 'afraid_panicked']

export function LogStressPage() {
  const { m } = useI18n()
  const [time, setTime] = useState(nowTime)
  const [mood, setMood] = useState<StressEntry['mood']>('calm_energetic')
  const form = useEntryForm('stress', (entry) => {
    setPeriod(entry.period)
    setMood(entry.mood)
    setTime(shortTime(entry.time))
  })
  const [period, setPeriod] = useState<StressEntry['period']>(() => {
    const requested = form.params.get('period')
    if (requested === 'morning' || requested === 'evening') return requested
    return new Date().getHours() < 14 ? 'morning' : 'evening'
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    form.save({ period, mood, time }, m.stress.saved)
  }

  return (
    <div className="page-stack">
      <LogPageHeader icon="stress" title={form.editing ? m.stress.editTitle : m.stress.title} description={m.stress.subtitle} tone="rose" />
      {form.loading ? <LoadingCard /> : (
        <form className="form-card fade-up delay-1" onSubmit={submit}>
          <ChoiceGroup
            label={m.stress.period}
            columns="two"
            tone="rose"
            value={period}
            onChange={setPeriod}
            options={(['morning', 'evening'] as const).map((option) => ({ value: option, label: m.stress.periods[option] }))}
          />
          <div className="field-stack">
            <span className="field-label">{m.stress.pick}</span>
            <div className="mood-list" role="radiogroup" aria-label={m.stress.pick}>
              {moods.map((value, index) => (
                <button className={mood === value ? 'mood-option active' : 'mood-option'} key={value} type="button" role="radio" aria-checked={mood === value} onClick={() => setMood(value)}>
                  <span className={`mood-indicator level-${index + 1}`} />
                  <span><strong>{m.stress.moods[value][0]}</strong><small>{m.stress.moods[value][1]}</small></span>
                  <span className="radio-mark">{mood === value ? <span /> : null}</span>
                </button>
              ))}
            </div>
          </div>
          <FormError message={form.error} />
          <SubmitButton saving={form.saving} tone="rose-button">{m.stress.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

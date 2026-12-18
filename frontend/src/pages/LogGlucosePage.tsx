import { useState } from 'react'
import type { FormEvent } from 'react'
import { ChoiceGroup, FormError, LoadingCard, SubmitButton, TimeInput } from '../components/FormParts'
import { Icon } from '../components/Icon'
import { LogPageHeader } from '../components/LogPageHeader'
import { RangeBadge } from '../components/RangeBadge'
import { useI18n } from '../i18n'
import { nowTime, shortTime } from '../lib/dates'
import { glucoseTags, suggestGlucoseTag } from '../lib/glucose'
import { useEntryForm } from '../lib/useEntryForm'
import type { GlucoseTag } from '../types'

export function LogGlucosePage() {
  const { m, num } = useI18n()
  const [time, setTime] = useState(nowTime)
  const [value, setValue] = useState('')
  const [quality, setQuality] = useState(4)
  const form = useEntryForm('glucose', (entry) => {
    setValue(String(entry.value))
    setTime(shortTime(entry.time))
    setTag(entry.tag)
    if (entry.sleep_quality) setQuality(entry.sleep_quality)
  })
  const [tag, setTag] = useState<GlucoseTag>(() => {
    const requested = form.params.get('tag') as GlucoseTag | null
    return requested && glucoseTags.includes(requested) ? requested : suggestGlucoseTag(nowTime())
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    form.save({ value: Number(value), time, tag, sleep_quality: tag === 'fasting' ? quality : null }, m.glucose.saved)
  }

  const numericValue = Number(value)

  return (
    <div className="page-stack">
      <LogPageHeader icon="glucose" title={form.editing ? m.glucose.editTitle : m.glucose.title} description={m.glucose.subtitle} />

      {form.loading ? <LoadingCard /> : (
        <form className="form-card fade-up delay-1" onSubmit={submit}>
          <label className="field-stack prominent-field">
            <span className="field-label">{m.glucose.value}</span>
            <span className="value-input">
              <input
                required
                autoFocus={!form.editing}
                inputMode="numeric"
                type="number"
                min="20"
                max="600"
                dir="ltr"
                placeholder={num(110, 0)}
                value={value}
                onChange={(event) => setValue(event.target.value)}
              />
              <span>{m.common.mgdl}</span>
            </span>
            <span className="value-status">{numericValue >= 20 ? <RangeBadge value={numericValue} /> : <span className="range-badge muted">{m.range.legend}</span>}</span>
          </label>

          <TimeInput label={m.common.time} value={time} onChange={setTime} />

          <ChoiceGroup
            label={m.glucose.when}
            columns="compact"
            value={tag}
            onChange={setTag}
            options={glucoseTags.map((option) => ({ value: option, label: m.glucose.tags[option] }))}
          />

          {tag === 'fasting' ? (
            <div className="quality-block">
              <div><Icon name="moon" size={20} /><span><strong>{m.glucose.sleepQuality}</strong><small>{m.glucose.sleepHint}</small></span></div>
              <div className="number-scale" role="radiogroup" aria-label={m.glucose.sleepQuality}>
                {[1, 2, 3, 4, 5].map((option) => (
                  <button className={quality === option ? 'active' : ''} key={option} type="button" role="radio" aria-checked={quality === option} onClick={() => setQuality(option)}>
                    {num(option, 0)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <FormError message={form.error} />
          <SubmitButton saving={form.saving}>{m.glucose.submit}</SubmitButton>
        </form>
      )}
    </div>
  )
}

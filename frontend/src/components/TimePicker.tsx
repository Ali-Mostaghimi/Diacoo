import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '../i18n'
import { nowTime } from '../lib/dates'
import { Icon } from './Icon'

/** Height of one row in the wheels; must match --wheel-item in index.css. */
const ITEM = 44
const HOURS = Array.from({ length: 24 }, (_, index) => index)
const MINUTES = Array.from({ length: 60 }, (_, index) => index)

function split(value: string) {
  const [hours = 0, minutes = 0] = value.split(':').map(Number)
  return { hours, minutes }
}

function join(hours: number, minutes: number) {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

type TimePickerProps = { label: string; value: string; onChange: (value: string) => void }

/** A time field in the app's own style: 24-hour, in the user's digits, picked on a sheet. */
export function TimePicker({ label, value, onChange }: TimePickerProps) {
  const { time } = useI18n()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const labelId = useId()

  function close(next?: string) {
    if (next) onChange(next)
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className="field-stack">
      <span className="field-label" id={labelId}>{label}</span>
      <button
        ref={trigger}
        type="button"
        className="time-trigger"
        aria-haspopup="dialog"
        aria-labelledby={labelId}
        aria-describedby={`${labelId}-value`}
        onClick={() => setOpen(true)}
      >
        <span className="time-trigger-value" id={`${labelId}-value`}>{time(value)}</span>
        <Icon name="clock" size={19} />
      </button>
      {/* In <body>: an animated (transformed) ancestor would otherwise trap position: fixed. */}
      {open ? createPortal(<TimeSheet label={label} value={value} onDone={close} />, document.body) : null}
    </div>
  )
}

function TimeSheet({ label, value, onDone }: { label: string; value: string; onDone: (value?: string) => void }) {
  const { m, time, two } = useI18n()
  const initial = split(value)
  const [hours, setHours] = useState(initial.hours)
  const [minutes, setMinutes] = useState(initial.minutes)
  const draft = join(hours, minutes)

  useEffect(() => {
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') onDone()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  function setNow() {
    const now = split(nowTime())
    setHours(now.hours)
    setMinutes(now.minutes)
  }

  return (
    <div className="sheet-backdrop" role="presentation" onClick={() => onDone()}>
      <div className="sheet time-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-heading">
          <h2>{label}</h2>
          <button className="icon-button small" type="button" aria-label={m.timePicker.close} onClick={() => onDone()}>
            <Icon name="close" size={18} />
          </button>
        </div>

        <p className="time-preview" aria-live="polite">{time(draft)}</p>

        <div className="time-wheels" dir="ltr">
          <Wheel values={HOURS} value={hours} onChange={setHours} label={m.timePicker.hour} format={two} autoFocus />
          <span className="time-wheel-colon" aria-hidden="true">:</span>
          <Wheel values={MINUTES} value={minutes} onChange={setMinutes} label={m.timePicker.minute} format={two} />
        </div>

        <div className="time-sheet-actions">
          <button className="secondary-button" type="button" onClick={setNow}>
            <Icon name="clock" size={18} /> {m.timePicker.now}
          </button>
          <button className="primary-button" type="button" onClick={() => onDone(draft)}>
            <Icon name="check" size={19} /> {m.timePicker.done}
          </button>
        </div>
      </div>
    </div>
  )
}

type WheelProps = {
  values: number[]
  value: number
  onChange: (value: number) => void
  label: string
  format: (value: number) => string
  autoFocus?: boolean
}

/** A scroll-snapping column. Scroll, tap a row, or use the arrow keys. */
function Wheel({ values, value, onChange, label, format, autoFocus }: WheelProps) {
  const list = useRef<HTMLDivElement>(null)
  const settle = useRef(0)
  // True while the wheel scrolls because the value changed, not because the
  // user scrolled it. Such scrolls must not feed back into the value.
  const programmatic = useRef(false)
  const latestIndex = useRef(0)
  const index = values.indexOf(value)
  const id = useId()

  // Keep the selected row in the middle when the value changes from outside
  // (first render, "Now", keyboard, tapping a row).
  useEffect(() => {
    latestIndex.current = index
    const element = list.current
    if (!element || Math.round(element.scrollTop / ITEM) === index) return
    const firstRender = element.dataset.ready !== 'true'
    element.dataset.ready = 'true'
    programmatic.current = true
    element.scrollTo({ top: index * ITEM, behavior: firstRender ? 'auto' : 'smooth' })
  }, [index])

  useEffect(() => {
    if (autoFocus) list.current?.focus({ preventScroll: true })
    return () => window.clearTimeout(settle.current)
  }, [autoFocus])

  function onScroll() {
    window.clearTimeout(settle.current)
    settle.current = window.setTimeout(() => {
      const element = list.current
      if (!element) return
      const target = latestIndex.current
      if (programmatic.current) {
        // A quick series of changes can interrupt the smooth scroll: finish it.
        programmatic.current = false
        if (Math.round(element.scrollTop / ITEM) !== target) element.scrollTo({ top: target * ITEM })
        return
      }
      const next = Math.min(values.length - 1, Math.max(0, Math.round(element.scrollTop / ITEM)))
      if (next !== target) onChange(values[next])
    }, 100)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }
    let next = index
    if (event.key in steps) next = index + steps[event.key]
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = values.length - 1
    else return
    event.preventDefault()
    onChange(values[Math.min(values.length - 1, Math.max(0, next))])
  }

  return (
    <div
      ref={list}
      className="time-wheel"
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${value}`}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
    >
      {values.map((item) => (
        <div
          key={item}
          id={`${id}-${item}`}
          role="option"
          aria-selected={item === value}
          className={item === value ? 'time-wheel-item selected' : 'time-wheel-item'}
          onClick={() => onChange(item)}
        >
          {format(item)}
        </div>
      ))}
    </div>
  )
}

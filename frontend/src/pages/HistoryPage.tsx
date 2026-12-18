import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { entryKinds, toneOf } from '../components/entryKinds'
import { Icon } from '../components/Icon'
import { RangeBadge } from '../components/RangeBadge'
import { useI18n } from '../i18n'
import type { Messages } from '../i18n'
import { getApiError } from '../lib/api'
import { daysAgoIso, todayIso } from '../lib/dates'
import { trackingApi } from '../lib/trackingApi'
import { useLoad } from '../lib/useLoad'
import { useAppStore } from '../store/useAppStore'
import type { EntryByKind, EntryKind } from '../types'

type AnyEntry = { [K in EntryKind]: { kind: K; entry: EntryByKind[K] } }[EntryKind]

async function loadHistory(): Promise<AnyEntry[]> {
  const range = { date_from: daysAgoIso(13) }
  const [glucose, meal, insulin, activity, stress] = await Promise.all([
    trackingApi.list('glucose', range),
    trackingApi.list('meal', range),
    trackingApi.list('insulin', range),
    trackingApi.list('activity', range),
    trackingApi.list('stress', range),
  ])
  const all: AnyEntry[] = [
    ...glucose.map((entry) => ({ kind: 'glucose' as const, entry })),
    ...meal.map((entry) => ({ kind: 'meal' as const, entry })),
    ...insulin.map((entry) => ({ kind: 'insulin' as const, entry })),
    ...activity.map((entry) => ({ kind: 'activity' as const, entry })),
    ...stress.map((entry) => ({ kind: 'stress' as const, entry })),
  ]
  return all.sort((a, b) => `${b.entry.date}${b.entry.time}`.localeCompare(`${a.entry.date}${a.entry.time}`))
}

function describe(item: AnyEntry, m: Messages, num: (value: number, digits?: number) => string, t: (text: string, vars: Record<string, string | number>) => string) {
  switch (item.kind) {
    case 'glucose':
      return {
        title: `${num(item.entry.value, 0)} ${m.common.mgdl}`,
        detail: [m.glucose.tags[item.entry.tag], item.entry.sleep_quality ? t(m.history.sleepQuality, { value: num(item.entry.sleep_quality, 0) }) : ''].filter(Boolean).join(' · '),
      }
    case 'meal':
      return { title: m.meal.types[item.entry.meal], detail: t(m.history.carbs, { value: m.meal.carbLevels[item.entry.carbs - 1] }) }
    case 'insulin':
      return { title: `${m.insulin.types[item.entry.type]} · ${num(Number(item.entry.amount))} ${m.common.unit}`, detail: m.insulin.hints[item.entry.type] }
    case 'activity':
      return { title: `${num(item.entry.duration_minutes, 0)} ${m.common.minutes}`, detail: m.activity.levels[item.entry.intensity] }
    case 'stress':
      return { title: m.stress.moods[item.entry.mood][0], detail: m.stress.periods[item.entry.period] }
  }
}

export function HistoryPage() {
  const { m, t, num, time, date } = useI18n()
  const showToast = useAppStore((state) => state.showToast)
  const { data, error, loading, reload } = useLoad(loadHistory, [])
  const [filter, setFilter] = useState<EntryKind | 'all'>('all')
  const [pendingDelete, setPendingDelete] = useState<AnyEntry | null>(null)
  const [deleting, setDeleting] = useState(false)

  const items = (data ?? []).filter((item) => filter === 'all' || item.kind === filter)
  const days = [...new Set(items.map((item) => item.entry.date))]
  const today = todayIso()
  const yesterday = daysAgoIso(1)
  const dayLabel = (day: string) =>
    day === today ? m.common.today : day === yesterday ? m.common.yesterday : date(day, { weekday: 'long', day: 'numeric', month: 'long' })

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await trackingApi.remove(pendingDelete.kind, pendingDelete.entry.id)
      showToast(m.history.deleted)
      setPendingDelete(null)
      reload()
    } catch (deleteError) {
      showToast(getApiError(deleteError), 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page-stack">
      <header className="page-title fade-up">
        <h1>{m.history.title}</h1>
        <p>{m.history.subtitle}</p>
      </header>

      <div className="filter-row fade-up delay-1" role="tablist">
        <button className={filter === 'all' ? 'filter-chip active' : 'filter-chip'} type="button" role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>
          {m.history.all}
        </button>
        {entryKinds.map((item) => (
          <button key={item.kind} className={filter === item.kind ? 'filter-chip active' : 'filter-chip'} type="button" role="tab" aria-selected={filter === item.kind} onClick={() => setFilter(item.kind)}>
            <Icon name={item.icon} size={15} />
            {m.kinds[item.kind]}
          </button>
        ))}
      </div>

      {error ? (
        <div className="inline-error" role="alert">
          <span>{error}</span>
          <button className="link-button" type="button" onClick={reload}>{m.common.retry}</button>
        </div>
      ) : null}

      {loading && !data ? <div className="center-state"><span className="spinner" aria-label={m.common.loading} /></div> : null}

      {data && items.length === 0 ? (
        <div className="empty-state fade-up">
          <span className="quick-icon tone-green"><Icon name="history" size={26} /></span>
          <strong>{m.history.empty}</strong>
          <p>{m.history.emptyBody}</p>
        </div>
      ) : null}

      {days.map((day) => (
        <section className="history-day fade-up" key={day}>
          <h2>{dayLabel(day)}</h2>
          <ul className="entry-list">
            {items.filter((item) => item.entry.date === day).map((item) => {
              const kind = toneOf[item.kind]
              const { title, detail } = describe(item, m, num, t)
              return (
                <li className="entry-row" key={`${item.kind}-${item.entry.id}`}>
                  <span className={`entry-icon tone-${kind.tone}`}><Icon name={kind.icon} size={20} /></span>
                  <Link className="entry-copy" to={`${kind.to}?id=${item.entry.id}`} aria-label={`${m.common.edit}: ${title}`}>
                    <strong>{title}</strong>
                    <span>{detail}</span>
                  </Link>
                  {item.kind === 'glucose' ? <RangeBadge value={item.entry.value} /> : null}
                  <span className="entry-time">{time(item.entry.time)}</span>
                  <button className="icon-button small ghost" type="button" aria-label={`${m.common.delete}: ${title}`} onClick={() => setPendingDelete(item)}>
                    <Icon name="trash" size={17} />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {pendingDelete ? (
        <ConfirmDialog
          message={m.history.confirmDelete}
          confirmLabel={m.common.delete}
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      ) : null}
    </div>
  )
}

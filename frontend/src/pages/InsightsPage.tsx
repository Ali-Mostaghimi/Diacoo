import { useState } from 'react'
import { GlucoseChart } from '../components/GlucoseChart'
import { SectionCard } from '../components/SectionCard'
import { useI18n } from '../i18n'
import { daysAgoIso } from '../lib/dates'
import { average, glucoseRange, glucoseTags } from '../lib/glucose'
import { trackingApi } from '../lib/trackingApi'
import { useLoad } from '../lib/useLoad'

export function InsightsPage() {
  const { m, num, pct, date } = useI18n()
  const [days, setDays] = useState<7 | 30>(7)
  const { data, error, reload } = useLoad(
    () => trackingApi.list('glucose', { date_from: daysAgoIso(days - 1) }),
    [days],
  )

  const readings = data ?? []
  const values = readings.map((entry) => entry.value)
  const counts = { low: 0, inRange: 0, high: 0 }
  values.forEach((value) => { counts[glucoseRange(value)] += 1 })
  const share = (count: number) => (values.length ? count / values.length : 0)

  // Seven columns either way: single days, or groups of days for the 30-day view.
  const bucketSize = days === 7 ? 1 : 5
  const buckets = Array.from({ length: days / bucketSize }, (_, index) => {
    const start = days - 1 - index * bucketSize
    const dates = Array.from({ length: bucketSize }, (_, offset) => daysAgoIso(start - offset))
    const bucketValues = readings.filter((entry) => dates.includes(entry.date)).map((entry) => entry.value)
    const label = bucketSize === 1 ? date(dates[0], { weekday: 'narrow' }) : date(dates[0], { day: 'numeric', month: 'numeric' })
    return { label, value: average(bucketValues) }
  })

  return (
    <div className="page-stack">
      <header className="page-title fade-up">
        <h1>{m.insights.title}</h1>
        <p>{m.insights.subtitle}</p>
      </header>

      <div className="segmented fade-up delay-1" role="radiogroup">
        {([7, 30] as const).map((option) => (
          <button key={option} type="button" role="radio" aria-checked={days === option} className={days === option ? 'active' : ''} onClick={() => setDays(option)}>
            {option === 7 ? m.insights.days7 : m.insights.days30}
          </button>
        ))}
      </div>

      {error ? (
        <div className="inline-error" role="alert">
          <span>{error}</span>
          <button className="link-button" type="button" onClick={reload}>{m.common.retry}</button>
        </div>
      ) : null}

      <div className="stat-grid fade-up delay-1">
        <div className="stat stat-green">
          <span>{m.insights.average}</span>
          <strong>{values.length ? num(average(values)!, 0) : '—'}<small> {m.common.mgdl}</small></strong>
        </div>
        <div className="stat stat-green">
          <span>{m.insights.timeInRange}</span>
          <strong>{values.length ? pct(share(counts.inRange)) : '—'}</strong>
        </div>
        <div className="stat stat-blue">
          <span>{m.insights.lowest}</span>
          <strong>{values.length ? num(Math.min(...values), 0) : '—'}</strong>
        </div>
        <div className="stat stat-orange">
          <span>{m.insights.highest}</span>
          <strong>{values.length ? num(Math.max(...values), 0) : '—'}</strong>
        </div>
      </div>

      <SectionCard className="fade-up delay-2" title={m.dashboard.weekHint} description={`${m.insights.count}: ${num(values.length, 0)}`}>
        {values.length ? <GlucoseChart points={buckets} /> : <p className="muted-text">{m.insights.empty}</p>}
      </SectionCard>

      {values.length ? (
        <>
          <SectionCard className="fade-up delay-2" title={m.insights.distribution}>
            <div className="distribution-bar" aria-hidden="true">
              {(['low', 'inRange', 'high'] as const).map((range) => (
                <span key={range} className={range} style={{ flexGrow: counts[range] }} />
              ))}
            </div>
            <ul className="distribution-legend">
              {(['low', 'inRange', 'high'] as const).map((range) => (
                <li key={range}>
                  <span className={`legend-dot ${range}`} />
                  <span>{m.range[range]}</span>
                  <strong>{pct(share(counts[range]))}</strong>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard className="fade-up delay-3" title={m.insights.byTag}>
            <ul className="tag-averages">
              {glucoseTags.map((tag) => {
                const tagValues = readings.filter((entry) => entry.tag === tag).map((entry) => entry.value)
                const tagAverage = average(tagValues)
                return (
                  <li key={tag}>
                    <span>{m.glucose.tags[tag]}</span>
                    <span className="tag-bar">
                      {tagAverage !== null ? <span className={glucoseRange(tagAverage)} style={{ width: `${Math.min(tagAverage, 300) / 3}%` }} /> : null}
                    </span>
                    <strong>{tagAverage === null ? '—' : num(tagAverage, 0)}</strong>
                  </li>
                )
              })}
            </ul>
          </SectionCard>
        </>
      ) : null}
    </div>
  )
}

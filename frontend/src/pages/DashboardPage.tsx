import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { entryKinds } from '../components/entryKinds'
import { GlucoseChart, type ChartPoint } from '../components/GlucoseChart'
import { Icon } from '../components/Icon'
import { RangeBadge } from '../components/RangeBadge'
import { SectionCard } from '../components/SectionCard'
import { useI18n } from '../i18n'
import { daysAgoIso, nowTime, toMinutes, todayIso } from '../lib/dates'
import { syncReminders } from '../lib/diacooNative'
import { average } from '../lib/glucose'
import { buildSchedule, isReminderDone } from '../lib/schedule'
import { trackingApi } from '../lib/trackingApi'
import { useLoad } from '../lib/useLoad'
import { useAppStore } from '../store/useAppStore'

function greetingKey(hour: number) {
  if (hour < 12) return 'morning' as const
  if (hour < 16) return 'afternoon' as const
  if (hour < 21) return 'evening' as const
  return 'night' as const
}

async function loadDashboard() {
  const today = todayIso()
  const [week, stress, insulin, activity, meal] = await Promise.all([
    trackingApi.list('glucose', { date_from: daysAgoIso(6) }),
    trackingApi.list('stress', { date_from: today }),
    trackingApi.list('insulin', { date_from: today }),
    trackingApi.list('activity', { date_from: today }),
    trackingApi.list('meal', { date_from: today }),
  ])
  return { week, glucose: week.filter((entry) => entry.date === today), stress, insulin, activity, meal }
}

export function DashboardPage() {
  const { m, t, num, time, date } = useI18n()
  const user = useAppStore((state) => state.user)!
  const { data, error, loading, reload } = useLoad(loadDashboard, [])

  // Reminders follow today's entries, also after one was deleted or logged elsewhere.
  useEffect(() => {
    if (data) syncReminders(user.profile, m, data)
  }, [data, user.profile, m])

  const today = todayIso()
  const now = toMinutes(nowTime())
  const schedule = buildSchedule(user.profile)
  const done = (reminder: (typeof schedule)[number]) =>
    data ? isReminderDone(reminder, data) : false
  const next = schedule.find((reminder) => !done(reminder) && toMinutes(reminder.time) >= now - 30)

  const latest = data?.glucose[0]
  const todayAverage = average(data?.glucose.map((entry) => entry.value) ?? [])
  const insulinUnits = (data?.insulin ?? []).reduce((sum, entry) => sum + Number(entry.amount), 0)
  const activityMinutes = (data?.activity ?? []).reduce((sum, entry) => sum + entry.duration_minutes, 0)

  const chartPoints: ChartPoint[] = Array.from({ length: 7 }, (_, index) => {
    const day = daysAgoIso(6 - index)
    const values = (data?.week ?? []).filter((entry) => entry.date === day).map((entry) => entry.value)
    return { label: date(day, { weekday: 'narrow' }), value: average(values) }
  })

  return (
    <div className="page-stack">
      <section className="dashboard-greeting fade-up">
        <div>
          <p>
            {user.first_name
              ? t(m.dashboard.greetingWithName, { greeting: m.dashboard[greetingKey(new Date().getHours())], name: user.first_name })
              : m.dashboard[greetingKey(new Date().getHours())]}
          </p>
          <h1>{m.dashboard.question}</h1>
        </div>
        <span className="date-chip">{date(today, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
      </section>

      {error ? (
        <div className="inline-error" role="alert">
          <span>{error}</span>
          <button className="link-button" type="button" onClick={reload}>{m.common.retry}</button>
        </div>
      ) : null}

      <section className="hero-card fade-up delay-1">
        {latest ? (
          <Link to="/insights" className="hero-reading">
            <span className="hero-label">{m.dashboard.lastReading} · {time(latest.time)}</span>
            <span className="hero-value">
              <strong>{num(latest.value, 0)}</strong>
              <small>{m.common.mgdl}</small>
            </span>
            <span className="hero-meta">
              <RangeBadge value={latest.value} />
              <span>{m.glucose.tags[latest.tag]}</span>
            </span>
          </Link>
        ) : (
          <Link to="/log/glucose" className="hero-reading">
            <span className="hero-label">{m.dashboard.lastReading}</span>
            <span className="hero-empty">{loading ? m.common.loading : m.dashboard.noReading}</span>
            {!loading ? <span className="hero-cta">{m.dashboard.logFirst} <Icon name="forward" size={16} /></span> : null}
          </Link>
        )}

        <div className="hero-next">
          {next ? (
            <>
              <span className="hero-label"><span className="pulse-dot" /> {m.dashboard.nextReminder}</span>
              <strong>{m.reminders[next.id]}</strong>
              <span className="hero-next-row">
                <span className="hero-time">{time(next.time)}</span>
                <Link className="hero-chip" to={next.route}>{m.dashboard.logNow}</Link>
              </span>
            </>
          ) : (
            <>
              <span className="hero-label"><Icon name="moon" size={15} /> {m.dashboard.allDone}</span>
              <span className="hero-next-body">{m.dashboard.allDoneBody}</span>
            </>
          )}
        </div>
      </section>

      <section className="fade-up delay-2">
        <div className="inline-heading"><h2>{m.dashboard.quickLog}</h2></div>
        <div className="quick-actions">
          {entryKinds.map((action) => (
            <Link key={action.kind} to={action.to} className="quick-action">
              <span className={`quick-icon tone-${action.tone}`}><Icon name={action.icon} size={24} /></span>
              <span>{m.kinds[action.kind]}</span>
            </Link>
          ))}
        </div>
      </section>

      <SectionCard className="fade-up delay-2" title={m.dashboard.todaySummary}>
        <div className="stat-grid">
          <Stat label={m.dashboard.avgGlucose} value={todayAverage === null ? '—' : num(todayAverage, 0)} unit={m.common.mgdl} tone="green" />
          <Stat label={m.dashboard.readings} value={num(data?.glucose.length ?? 0, 0)} tone="green" />
          <Stat label={m.dashboard.insulinToday} value={num(insulinUnits)} unit={m.common.unit} tone="blue" />
          <Stat label={m.dashboard.activityToday} value={num(activityMinutes, 0)} unit={m.common.minutes} tone="violet" />
        </div>
      </SectionCard>

      <SectionCard
        className="fade-up delay-3"
        title={m.dashboard.weekTitle}
        description={m.dashboard.weekHint}
        action={<Link className="link-button" to="/insights">{m.nav.insights}</Link>}
      >
        <GlucoseChart points={chartPoints} />
      </SectionCard>

      <SectionCard
        className="fade-up delay-3"
        title={m.dashboard.schedule}
        action={<Link className="link-button" to="/onboarding?edit=1">{m.dashboard.editSchedule}</Link>}
      >
        <div className="timeline-list">
          {schedule.map((reminder) => {
            const state = done(reminder) ? 'done' : reminder === next ? 'current' : toMinutes(reminder.time) < now ? 'missed' : 'upcoming'
            return (
              <Link to={reminder.route} className={`timeline-item ${state}`} key={reminder.id}>
                <span className="timeline-time">{time(reminder.time)}</span>
                <span className="timeline-marker">{state === 'done' ? <Icon name="check" size={12} /> : null}</span>
                <span className="timeline-copy">
                  <strong>{m.reminders[reminder.id]}</strong>
                  <span>{state === 'done' ? m.dashboard.done : state === 'missed' ? m.dashboard.missed : m.dashboard.upcoming}</span>
                </span>
              </Link>
            )
          })}
        </div>
      </SectionCard>
    </div>
  )
}

function Stat({ label, value, unit, tone }: { label: string; value: string; unit?: string; tone: string }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span>{label}</span>
      <strong>{value}{unit ? <small> {unit}</small> : null}</strong>
    </div>
  )
}

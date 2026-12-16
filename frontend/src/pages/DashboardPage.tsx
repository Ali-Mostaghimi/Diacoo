import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { SectionCard } from '../components/SectionCard'
import { buildRecurringAlarmPreview, diacooNative } from '../lib/diacooNative'
import { useAppStore } from '../store/useAppStore'

const quickActions: Array<{ to: string; label: string; icon: IconName; tone: string }> = [
  { to: '/log/glucose', label: 'قند خون', icon: 'glucose', tone: 'green' },
  { to: '/log/meal', label: 'غذا', icon: 'meal', tone: 'orange' },
  { to: '/log/insulin', label: 'انسولین', icon: 'insulin', tone: 'blue' },
  { to: '/log/activity', label: 'فعالیت', icon: 'activity', tone: 'violet' },
  { to: '/log/stress', label: 'حال روحی', icon: 'stress', tone: 'rose' },
]

const timeline = [
  { time: '۰۷:۰۵', title: 'قند ناشتا و کیفیت خواب', detail: 'ثبت شد · ۱۰۵ mg/dL', state: 'done' },
  { time: '۰۸:۰۰', title: 'صبحانه و نوورپید', detail: 'ثبت شد · ۶ واحد', state: 'done' },
  { time: '۱۰:۰۰', title: 'قند دو ساعت بعد صبحانه', detail: 'یادآوری بعدی', state: 'current' },
  { time: '۱۲:۴۵', title: 'قند قبل ناهار', detail: '۲ ساعت و ۴۵ دقیقه دیگر', state: 'upcoming' },
  { time: '۱۸:۳۰', title: 'ثبت حال روحی عصر', detail: 'امروز', state: 'upcoming' },
]

export function DashboardPage() {
  const profileDraft = useAppStore((state) => state.profileDraft)
  const alarms = buildRecurringAlarmPreview(profileDraft)

  function handleTodayOverride() {
    const firstAlarm = alarms[0]
    diacooNative.rescheduleAlarm({
      id: firstAlarm.id,
      title: firstAlarm.label,
      type: firstAlarm.type,
      overrideScope: 'today',
      triggerEpochMs: Date.now() + 45 * 60 * 1000,
    })
  }

  return (
    <div className="dashboard-page space-y-5">
      <section className="dashboard-greeting fade-up">
        <div>
          <p>صبح بخیر، علی</p>
          <h1>امروز حالت چطوره؟</h1>
        </div>
        <span className="date-chip">شنبه، ۲۰ تیر</span>
      </section>

      <section className="next-action-card fade-up delay-1">
        <div className="next-action-topline">
          <span><span className="pulse-dot" /> یادآوری بعدی</span>
          <button type="button" onClick={handleTodayOverride}>تغییر ساعت</button>
        </div>
        <div className="next-action-content">
          <div className="next-action-icon"><Icon name="glucose" size={28} /></div>
          <div>
            <h2>قند دو ساعت بعد صبحانه</h2>
            <p>لطفاً در زمان مناسب قند خونت را اندازه بگیر.</p>
          </div>
          <strong>۱۰:۰۰</strong>
        </div>
      </section>

      <section className="quick-section fade-up delay-2">
        <div className="inline-heading">
          <h2>ثبت سریع</h2>
          <span>یک مورد را انتخاب کن</span>
        </div>
        <div className="quick-actions">
          {quickActions.map((action) => (
            <Link key={action.to} to={action.to} className="quick-action">
              <span className={`quick-icon tone-${action.tone}`}><Icon name={action.icon} size={24} /></span>
              <span>{action.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <SectionCard
        className="fade-up delay-3"
        title="وضعیت امروز"
        action={<button className="link-button" type="button">جزئیات</button>}
      >
        <div className="daily-summary">
          <div className="progress-ring"><span>۴</span><small>از ۱۰</small></div>
          <div className="summary-metrics">
            <div><span className="metric-dot green" /><p>میانگین قند</p><strong>۱۱۲</strong></div>
            <div><span className="metric-dot blue" /><p>کیفیت خواب</p><strong>۴ از ۵</strong></div>
            <div><span className="metric-dot orange" /><p>انسولین امروز</p><strong>۶ واحد</strong></div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        className="fade-up delay-3"
        title="برنامه امروز"
        action={<button className="link-button" type="button">ویرایش</button>}
      >
        <div className="timeline-list">
          {timeline.map((item) => (
            <div className={`timeline-item ${item.state}`} key={`${item.time}-${item.title}`}>
              <div className="timeline-time">{item.time}</div>
              <div className="timeline-marker">{item.state === 'done' ? <Icon name="check" size={14} /> : null}</div>
              <div className="timeline-copy">
                <strong>{item.title}</strong>
                <span>{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

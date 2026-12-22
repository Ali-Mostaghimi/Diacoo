import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Icon } from '../components/Icon'
import type { IconName } from '../components/Icon'
import { LanguageSegmented } from '../components/LanguageToggle'
import { SectionCard } from '../components/SectionCard'
import { useI18n } from '../i18n'
import { clearReminders } from '../lib/diacooNative'
import { closeOutbox, useOutbox } from '../lib/outbox'
import { accountApi } from '../lib/trackingApi'
import { useAppStore, type ThemePreference } from '../store/useAppStore'

const themeIcons: Record<ThemePreference, IconName> = { system: 'clock', light: 'sun', dark: 'moon' }

export function ProfilePage() {
  const navigate = useNavigate()
  const { m, t, time, num } = useI18n()
  const user = useAppStore((state) => state.user)!
  const theme = useAppStore((state) => state.theme)
  const setTheme = useAppStore((state) => state.setTheme)
  const logout = useAppStore((state) => state.logout)
  const [confirming, setConfirming] = useState(false)
  const waiting = useOutbox((state) => state.entries.length)
  const { profile } = user

  function signOut() {
    const { refreshToken } = useAppStore.getState()
    if (refreshToken) void accountApi.logout(refreshToken)
    clearReminders(profile)
    closeOutbox()
    logout()
    navigate('/auth', { replace: true })
  }

  return (
    <div className="page-stack">
      <section className="profile-card fade-up">
        <span className="avatar large">{(user.first_name || user.username).slice(0, 1).toUpperCase()}</span>
        <div>
          <h1>{[user.first_name, user.last_name].filter(Boolean).join(' ') || user.username}</h1>
          <p dir="ltr">@{user.username}{user.email ? ` · ${user.email}` : ''}</p>
        </div>
      </section>

      <SectionCard className="fade-up delay-1" title={m.profile.preferences}>
        <div className="setting-row">
          <span><Icon name="globe" size={19} /> {m.profile.language}</span>
          <LanguageSegmented />
        </div>
        <div className="setting-row">
          <span><Icon name={themeIcons[theme]} size={19} /> {m.profile.theme}</span>
          <div className="segmented" role="radiogroup">
            {(Object.keys(themeIcons) as ThemePreference[]).map((option) => (
              <button key={option} type="button" role="radio" aria-checked={theme === option} className={theme === option ? 'active' : ''} onClick={() => setTheme(option)}>
                {m.profile.themes[option]}
              </button>
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        className="fade-up delay-2"
        title={m.profile.routine}
        description={m.profile.routineBody}
        action={<Link className="link-button" to="/onboarding?edit=1">{m.profile.editRoutine}</Link>}
      >
        <dl className="routine-grid">
          <div><dt>{m.profile.wake}</dt><dd>{time(profile.wake_time)}</dd></div>
          <div><dt>{m.profile.sleep}</dt><dd>{time(profile.sleep_time)}</dd></div>
          <div><dt>{m.onboarding.breakfast}</dt><dd>{time(profile.breakfast_time)}</dd></div>
          <div><dt>{m.onboarding.lunch}</dt><dd>{time(profile.lunch_time)}</dd></div>
          <div><dt>{m.onboarding.dinner}</dt><dd>{time(profile.dinner_time)}</dd></div>
          <div>
            <dt>{m.profile.lantus}</dt>
            <dd>{time(profile.lantus_time)}</dd>
            {profile.lantus_dose ? <dd className="routine-sub">{num(Number(profile.lantus_dose))} {m.common.unit}</dd> : null}
          </div>
        </dl>
      </SectionCard>

      <button className="secondary-button danger fade-up delay-3" type="button" onClick={() => setConfirming(true)}>
        <Icon name="logout" size={19} /> {m.profile.logout}
      </button>

      <p className="disclaimer">{m.profile.disclaimer}</p>

      {confirming ? (
        <ConfirmDialog message={waiting ? t(m.outbox.confirmLogout, { count: num(waiting, 0) }) : m.profile.confirmLogout} confirmLabel={m.profile.logout} onConfirm={signOut} onCancel={() => setConfirming(false)} />
      ) : null}
    </div>
  )
}

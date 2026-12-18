import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LanguageToggle } from '../components/LanguageToggle'
import { useI18n } from '../i18n'
import { getApiError } from '../lib/api'
import { accountApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'

export function AuthPage() {
  const navigate = useNavigate()
  const { m, language } = useI18n()
  const setAuthTokens = useAppStore((state) => state.setAuthTokens)
  const setUser = useAppStore((state) => state.setUser)
  const [registering, setRegistering] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', first_name: '', email: '' })
  const [status, setStatus] = useState({ loading: false, error: '' })

  const setField = (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: event.target.value })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ loading: true, error: '' })
    try {
      if (registering) await accountApi.register(form)
      const tokens = await accountApi.login(form.username, form.password)
      setAuthTokens(tokens.access, tokens.refresh)
      let me = await accountApi.me()
      // A new account starts in the language chosen on this screen.
      if (registering && me.profile.language !== language) {
        me = { ...me, profile: await accountApi.updateProfile({ language }) }
      }
      setUser(me)
      navigate(me.profile.onboarding_completed ? '/dashboard' : '/onboarding', { replace: true })
    } catch (error) {
      setStatus({ loading: false, error: getApiError(error) })
    }
  }

  return (
    <div className="auth-page fade-up">
      <header className="welcome-brand">
        <Link className="icon-button" to="/" aria-label={m.common.back}><Icon name="back" size={20} /></Link>
        <LanguageToggle />
      </header>
      <div className="step-copy">
        <span className="brand-mark large centered"><span /></span>
        <h1>{registering ? m.auth.registerTitle : m.auth.loginTitle}</h1>
        <p>{m.auth.subtitle}</p>
      </div>
      <form className="form-card" onSubmit={handleSubmit}>
        {registering ? (
          <label className="field-stack">
            <span className="field-label">{m.auth.firstName}</span>
            <input className="text-input" required autoComplete="given-name" value={form.first_name} onChange={setField('first_name')} />
          </label>
        ) : null}
        <label className="field-stack">
          <span className="field-label">{m.auth.username}</span>
          <input className="text-input" dir="ltr" required autoCapitalize="none" autoComplete="username" value={form.username} onChange={setField('username')} />
        </label>
        {registering ? (
          <label className="field-stack">
            <span className="field-label">{m.auth.email}</span>
            <input className="text-input" dir="ltr" type="email" autoComplete="email" value={form.email} onChange={setField('email')} />
          </label>
        ) : null}
        <label className="field-stack">
          <span className="field-label">{m.auth.password}</span>
          <input className="text-input" dir="ltr" required minLength={8} type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={form.password} onChange={setField('password')} />
          {registering ? <small className="field-helper">{m.auth.passwordHint}</small> : null}
        </label>
        {status.error ? <p className="form-message error" role="alert">{status.error}</p> : null}
        <button className="primary-button" disabled={status.loading}>
          {status.loading ? m.auth.wait : registering ? m.auth.register : m.auth.login}
        </button>
        <button className="text-button" type="button" onClick={() => { setRegistering(!registering); setStatus({ loading: false, error: '' }) }}>
          {registering ? m.auth.toLogin : m.auth.toRegister}
        </button>
      </form>
    </div>
  )
}

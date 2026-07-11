import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient, getApiError } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

export function AuthPage() {
  const navigate = useNavigate()
  const setAuthTokens = useAppStore((state) => state.setAuthTokens)
  const [registering, setRegistering] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', first_name: '', email: '' })
  const [status, setStatus] = useState({ loading: false, error: '' })

  const setField = (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: event.target.value })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setStatus({ loading: true, error: '' })
    try {
      if (registering) await apiClient.post('/auth/register/', form)
      const { data } = await apiClient.post('/auth/token/', {
        username: form.username,
        password: form.password,
      })
      setAuthTokens(data.access, data.refresh)
      navigate(registering ? '/onboarding' : '/dashboard')
    } catch (error) {
      setStatus({ loading: false, error: getApiError(error) })
    }
  }

  return (
    <div className="onboarding-page auth-page fade-up">
      <div className="step-copy">
        <h1>{registering ? 'ساخت حساب' : 'ورود به دیاکو'}</h1>
        <p>برای ذخیره امن اطلاعات روزانه وارد حساب خودت شو.</p>
      </div>
      <form className="form-card space-y-5" onSubmit={handleSubmit}>
        {registering ? <label className="field-stack"><span className="field-label">نام</span><input required value={form.first_name} onChange={setField('first_name')} /></label> : null}
        <label className="field-stack"><span className="field-label">نام کاربری</span><input required autoComplete="username" value={form.username} onChange={setField('username')} /></label>
        {registering ? <label className="field-stack"><span className="field-label">ایمیل</span><input type="email" value={form.email} onChange={setField('email')} /></label> : null}
        <label className="field-stack"><span className="field-label">رمز عبور</span><input required minLength={8} type="password" autoComplete={registering ? 'new-password' : 'current-password'} value={form.password} onChange={setField('password')} /></label>
        {status.error ? <p className="form-message error">{status.error}</p> : null}
        <button className="primary-button" disabled={status.loading}>{status.loading ? 'کمی صبر کن…' : registering ? 'ثبت‌نام و ادامه' : 'ورود'}</button>
        <button className="text-button auth-switch" type="button" onClick={() => setRegistering(!registering)}>{registering ? 'حساب دارم؛ ورود' : 'حساب ندارم؛ ثبت‌نام'}</button>
      </form>
    </div>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { messages, useI18n } from '../i18n'
import { getApiError } from '../lib/api'
import { syncReminders } from '../lib/diacooNative'
import { accountApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'

/** Loads the signed-in user's account, then gates the app on onboarding. */
export function RequireSession() {
  const token = useAppStore((state) => state.authToken)
  const user = useAppStore((state) => state.user)
  const setUser = useAppStore((state) => state.setUser)
  const { pathname } = useLocation()
  const { m } = useI18n()
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const me = await accountApi.me()
      setUser(me)
      syncReminders(me.profile, messages[me.profile.language])
    } catch (loadError) {
      if (useAppStore.getState().authToken) setError(getApiError(loadError))
    }
  }, [setUser])

  useEffect(() => {
    if (token && !user) load()
  }, [token, user, load])

  if (!token) return <Navigate to="/auth" replace />

  if (!user) {
    return (
      <div className="center-state">
        {error ? (
          <>
            <p>{error}</p>
            <button className="secondary-button" type="button" onClick={load}>{m.common.retry}</button>
          </>
        ) : <span className="spinner" aria-label={m.common.loading} />}
      </div>
    )
  }

  if (!user.profile.onboarding_completed && pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

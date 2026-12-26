import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useAppStore } from '../store/useAppStore'
import type { EntryByKind, EntryKind } from '../types'
import { getApiError } from './api'
import { todayIso } from './dates'
import { clearAnsweredReminders } from './diacooNative'
import { newClientId, saveToOutbox } from './outbox'
import { trackingApi } from './trackingApi'

type Fields = Record<string, unknown>

/** JSON, or a multipart form when there is a photo to send. */
function toPayload(fields: Fields) {
  if (!Object.values(fields).some((value) => value instanceof File)) return fields
  const form = new FormData()
  Object.entries(fields).forEach(([name, value]) => form.append(name, value instanceof File ? value : String(value)))
  return form
}

function fingerprint(fields: Fields) {
  return JSON.stringify(fields, (_, value) => (value instanceof File ? [value.name, value.size, value.lastModified] : value))
}

/**
 * Shared create/edit logic for the log pages. With `?id=` in the URL the entry
 * is loaded for editing and saved with PATCH; otherwise a new one is created,
 * in the Android app through the outbox on the phone.
 */
export function useEntryForm<K extends EntryKind>(kind: K, onLoad: (entry: EntryByKind[K]) => void) {
  const navigate = useNavigate()
  const { m } = useI18n()
  const [params] = useSearchParams()
  const showToast = useAppStore((state) => state.showToast)
  const id = params.get('id')
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const lastAttempt = useRef({ fingerprint: '', clientId: '' })

  useEffect(() => {
    if (!id) return
    let active = true
    trackingApi.get(kind, id)
      .then((entry) => { if (active) onLoad(entry) })
      .catch((loadError) => { if (active) setError(getApiError(loadError)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // Load once per entry; onLoad only copies fields into local state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id])

  async function save(fields: Fields, successMessage: string) {
    setSaving(true)
    setError('')
    try {
      if (id) {
        await trackingApi.update(kind, id, toPayload(fields))
        showToast(successMessage)
        navigate(-1)
        return
      }
      const entry = { date: todayIso(), ...fields }
      // Trying the same entry again keeps its id, so the server never adds it twice.
      const attempt = fingerprint(entry)
      if (lastAttempt.current.fingerprint !== attempt) lastAttempt.current = { fingerprint: attempt, clientId: newClientId() }
      const { clientId } = lastAttempt.current

      if (await saveToOutbox(kind, clientId, entry)) {
        showToast(m.outbox.saved)
      } else {
        await trackingApi.create(kind, toPayload({ ...entry, client_id: clientId }))
        showToast(successMessage)
      }
      const { user } = useAppStore.getState()
      if (user) clearAnsweredReminders(user.profile, m, { [kind]: [entry] })
      navigate('/dashboard')
    } catch (saveError) {
      setError(getApiError(saveError))
      setSaving(false)
    }
  }

  return { editing: Boolean(id), params, loading, saving, error, save }
}

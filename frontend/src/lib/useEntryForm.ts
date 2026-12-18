import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import type { EntryByKind, EntryKind } from '../types'
import { getApiError } from './api'
import { trackingApi } from './trackingApi'

/**
 * Shared create/edit logic for the log pages. With `?id=` in the URL the entry
 * is loaded for editing and saved with PATCH; otherwise a new one is created.
 */
export function useEntryForm<K extends EntryKind>(kind: K, onLoad: (entry: EntryByKind[K]) => void) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const showToast = useAppStore((state) => state.showToast)
  const id = params.get('id')
  const [loading, setLoading] = useState(Boolean(id))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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

  async function save(data: Record<string, unknown> | FormData, successMessage: string) {
    setSaving(true)
    setError('')
    try {
      if (id) await trackingApi.update(kind, id, data)
      else await trackingApi.create(kind, data)
      showToast(successMessage)
      if (id) navigate(-1)
      else navigate('/dashboard')
    } catch (saveError) {
      setError(getApiError(saveError))
      setSaving(false)
    }
  }

  return { editing: Boolean(id), params, loading, saving, error, save }
}

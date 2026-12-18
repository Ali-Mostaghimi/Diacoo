import { useEffect } from 'react'
import { useAppStore } from '../store/useAppStore'
import { Icon } from './Icon'

export function Toast() {
  const toast = useAppStore((state) => state.toast)
  const dismissToast = useAppStore((state) => state.dismissToast)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(dismissToast, 3200)
    return () => window.clearTimeout(timer)
  }, [toast, dismissToast])

  if (!toast) return null
  return (
    <div className={`toast ${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'} key={toast.id}>
      <Icon name={toast.tone === 'error' ? 'alert' : 'check'} size={18} />
      <span>{toast.message}</span>
    </div>
  )
}

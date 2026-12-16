import type { FormStatus } from '../types'

export function FormMessage({ status }: { status: FormStatus }) {
  if (!status.message) return null
  return <p className={`form-message ${status.type}`}>{status.message}</p>
}

export function FormMessage({ status }) {
  if (!status.message) return null
  return <p className={`form-message ${status.type}`}>{status.message}</p>
}

import { useI18n } from '../i18n'

type ConfirmDialogProps = {
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
  busy?: boolean
}

export function ConfirmDialog({ message, confirmLabel, onConfirm, onCancel, busy }: ConfirmDialogProps) {
  const { m } = useI18n()
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={message} onClick={(event) => event.stopPropagation()}>
        <p>{message}</p>
        <div className="dialog-actions">
          <button className="secondary-button" type="button" onClick={onCancel}>{m.common.cancel}</button>
          <button className="danger-button" type="button" disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

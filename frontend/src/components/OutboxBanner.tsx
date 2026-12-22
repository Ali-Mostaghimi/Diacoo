import { useEffect } from 'react'
import { useI18n } from '../i18n'
import { discardFromOutbox, refreshOutbox, renewUploadToken, retryOutbox, useOutbox, watchOutbox } from '../lib/outbox'
import { useAppStore } from '../store/useAppStore'
import { Icon } from './Icon'

/**
 * Shows which entries are still only on this phone, so nobody assumes they were
 * sent. Always mounted, because it also follows the uploads while a form is open.
 */
export function OutboxBanner({ visible }: { visible: boolean }) {
  const { m, t, num, time, date } = useI18n()
  const userId = useAppStore((state) => state.user?.id)
  const showToast = useAppStore((state) => state.showToast)
  const entries = useOutbox((state) => state.entries)

  useEffect(() => {
    refreshOutbox()
    void renewUploadToken()
    return watchOutbox(() => showToast(m.outbox.sent))
  }, [userId, showToast, m])

  if (!visible || !userId || entries.length === 0) return null
  const rejected = entries.some((entry) => entry.rejected)

  return (
    <section className={`outbox-banner${rejected ? ' rejected' : ''}`} aria-label={m.outbox.label} role="status">
      <div className="outbox-heading">
        <Icon name={rejected ? 'alert' : 'clock'} size={19} />
        <strong>{t(m.outbox.title, { count: num(entries.length, 0) })}</strong>
        <button className="link-button" type="button" onClick={retryOutbox}>{m.outbox.sendNow}</button>
      </div>
      <p>{rejected ? m.outbox.rejectedBody : m.outbox.body}</p>
      <ul>
        {entries.map((entry) => (
          <li key={entry.clientId}>
            <span>
              {m.kinds[entry.kind]} · {date(entry.date, { day: 'numeric', month: 'long' })} · {time(entry.time)}
              {entry.rejected ? <small>{entry.error ?? m.errors.generic}</small> : null}
            </span>
            {entry.rejected ? (
              <button className="link-button" type="button" aria-label={`${m.common.delete}: ${m.kinds[entry.kind]}`} onClick={() => discardFromOutbox(entry.clientId)}>
                {m.common.delete}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

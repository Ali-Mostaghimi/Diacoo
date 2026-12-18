import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { entryKinds } from './entryKinds'
import { Icon } from './Icon'

export function AddSheet({ onClose }: { onClose: () => void }) {
  const { m } = useI18n()
  return (
    <div className="sheet-backdrop" role="presentation" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={m.addSheet.title} onClick={(event) => event.stopPropagation()}>
        <div className="sheet-heading">
          <h2>{m.addSheet.title}</h2>
          <button className="icon-button small" type="button" aria-label={m.addSheet.close} onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="sheet-grid">
          {entryKinds.map((item) => (
            <Link key={item.kind} to={item.to} className="sheet-option" onClick={onClose}>
              <span className={`quick-icon tone-${item.tone}`}><Icon name={item.icon} size={24} /></span>
              <span>{m.kinds[item.kind]}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

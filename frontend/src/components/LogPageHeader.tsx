import { useNavigate } from 'react-router-dom'
import { useI18n } from '../i18n'
import { Icon } from './Icon'
import type { IconName } from './Icon'

type LogPageHeaderProps = { icon: IconName; title: string; description: string; tone?: string }

export function LogPageHeader({ icon, title, description, tone = 'green' }: LogPageHeaderProps) {
  const navigate = useNavigate()
  const { m } = useI18n()
  return (
    <header className="page-header fade-up">
      <button className="icon-button" type="button" aria-label={m.common.back} onClick={() => navigate(-1)}>
        <Icon name="back" size={20} />
      </button>
      <div className={`page-header-icon tone-${tone}`}>
        <Icon name={icon} size={24} />
      </div>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  )
}

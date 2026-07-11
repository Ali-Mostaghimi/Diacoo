import { Icon } from './Icon'
import type { IconName } from './Icon'

type LogPageHeaderProps = { icon: IconName; title: string; description: string; tone?: string }

export function LogPageHeader({ icon, title, description, tone = 'green' }: LogPageHeaderProps) {
  return (
    <header className="page-header fade-up">
      <div className={`page-header-icon tone-${tone}`}>
        <Icon name={icon} size={25} />
      </div>
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </header>
  )
}

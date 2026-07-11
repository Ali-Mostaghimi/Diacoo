import { Icon } from './Icon'

export function LogPageHeader({ icon, title, description, tone = 'green' }) {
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

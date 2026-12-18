import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { LanguageToggle } from '../components/LanguageToggle'
import { useI18n } from '../i18n'

export function WelcomePage() {
  const { m, num } = useI18n()
  const [first, second] = m.welcome.title.split('\n')

  return (
    <div className="welcome-page fade-up">
      <header className="welcome-brand">
        <span className="brand-lockup">
          <span className="brand-mark large"><span /></span>
          <span>{m.app.name}</span>
        </span>
        <LanguageToggle />
      </header>

      <div className="welcome-visual" aria-hidden="true">
        <div className="health-orbit orbit-one" />
        <div className="health-orbit orbit-two" />
        <div className="health-core">
          <Icon name="glucose" size={32} />
          <strong>{num(105, 0)}</strong>
          <span>{m.common.mgdl}</span>
        </div>
        <span className="floating-status status-top"><Icon name="moon" size={17} /> {m.welcome.goodSleep}</span>
        <span className="floating-status status-bottom"><Icon name="check" size={17} /> {m.welcome.todayPlan}</span>
      </div>

      <div className="welcome-copy">
        <span className="eyebrow">{m.welcome.eyebrow}</span>
        <h1>{first}<br />{second}</h1>
        <p>{m.welcome.body}</p>
      </div>

      <div className="welcome-actions">
        <Link className="primary-button" to="/auth">
          {m.welcome.cta}
          <Icon name="forward" size={19} />
        </Link>
      </div>
    </div>
  )
}

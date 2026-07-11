import { Link } from 'react-router-dom'
import { Icon } from '../components/Icon'

export function WelcomePage() {
  return (
    <div className="welcome-page fade-up">
      <header className="welcome-brand">
        <span className="brand-mark large"><span /></span>
        <span>دیاکو</span>
      </header>

      <div className="welcome-visual" aria-hidden="true">
        <div className="health-orbit orbit-one" />
        <div className="health-orbit orbit-two" />
        <div className="health-core">
          <Icon name="glucose" size={32} />
          <strong>۱۰۵</strong>
          <span>mg/dL</span>
        </div>
        <span className="floating-status status-top"><Icon name="moon" size={17} /> خواب خوب</span>
        <span className="floating-status status-bottom"><Icon name="check" size={17} /> برنامه امروز</span>
      </div>

      <div className="welcome-copy">
        <span className="eyebrow">همراه روزانه شما</span>
        <h1>مراقبت از دیابت،<br />ساده و منظم</h1>
        <p>زمان‌های مهم را به دیاکو بسپارید و ثبت‌های روزانه را در چند ثانیه انجام دهید.</p>
      </div>

      <div className="welcome-actions">
        <Link className="primary-button" to="/onboarding">
          تنظیم برنامه روزانه
          <Icon name="chevronLeft" size={19} />
        </Link>
        <Link className="text-button" to="/dashboard">مشاهده نسخه آزمایشی</Link>
      </div>
    </div>
  )
}

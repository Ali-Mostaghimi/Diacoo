import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { RequireSession } from './components/RequireSession'
import { messages } from './i18n'
import { AuthPage } from './pages/AuthPage'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import { InsightsPage } from './pages/InsightsPage'
import { LogActivityPage } from './pages/LogActivityPage'
import { LogGlucosePage } from './pages/LogGlucosePage'
import { LogInsulinPage } from './pages/LogInsulinPage'
import { LogMealPage } from './pages/LogMealPage'
import { LogStressPage } from './pages/LogStressPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ProfilePage } from './pages/ProfilePage'
import { WelcomePage } from './pages/WelcomePage'
import { useAppStore } from './store/useAppStore'

function useDocumentSettings() {
  const language = useAppStore((state) => state.language)
  const theme = useAppStore((state) => state.theme)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'fa' ? 'rtl' : 'ltr'
    document.title = `${messages[language].app.name} | ${messages[language].app.tagline}`
  }, [language])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = resolved
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#0f1519' : '#f5f7f5')
    }
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

function Home() {
  const token = useAppStore((state) => state.authToken)
  return token ? <Navigate to="/dashboard" replace /> : <WelcomePage />
}

function App() {
  useDocumentSettings()

  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<RequireSession />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/log/glucose" element={<LogGlucosePage />} />
            <Route path="/log/meal" element={<LogMealPage />} />
            <Route path="/log/insulin" element={<LogInsulinPage />} />
            <Route path="/log/activity" element={<LogActivityPage />} />
            <Route path="/log/stress" element={<LogStressPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App

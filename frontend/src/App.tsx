import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { DashboardPage } from './pages/DashboardPage'
import { LogActivityPage } from './pages/LogActivityPage'
import { LogGlucosePage } from './pages/LogGlucosePage'
import { LogInsulinPage } from './pages/LogInsulinPage'
import { LogMealPage } from './pages/LogMealPage'
import { LogStressPage } from './pages/LogStressPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { WelcomePage } from './pages/WelcomePage'
import { AuthPage } from './pages/AuthPage'
import { useAppStore } from './store/useAppStore'

function RequireAuth() {
  const token = useAppStore((state) => state.authToken)
  return token ? <Outlet /> : <Navigate to="/auth" replace />
}

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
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

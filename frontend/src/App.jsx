import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { DashboardPage } from './pages/DashboardPage'
import { LogActivityPage } from './pages/LogActivityPage'
import { LogGlucosePage } from './pages/LogGlucosePage'
import { LogInsulinPage } from './pages/LogInsulinPage'
import { LogMealPage } from './pages/LogMealPage'
import { LogStressPage } from './pages/LogStressPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { WelcomePage } from './pages/WelcomePage'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/log/glucose" element={<LogGlucosePage />} />
          <Route path="/log/meal" element={<LogMealPage />} />
          <Route path="/log/insulin" element={<LogInsulinPage />} />
          <Route path="/log/activity" element={<LogActivityPage />} />
          <Route path="/log/stress" element={<LogStressPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

export default App

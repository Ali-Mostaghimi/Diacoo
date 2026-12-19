import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { accountApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { RequireSession } from './RequireSession'

vi.mock('../lib/trackingApi', () => ({ accountApi: { me: vi.fn() } }))
vi.mock('../lib/diacooNative', () => ({ syncReminders: vi.fn() }))

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/auth" element={<p>sign-in page</p>} />
        <Route element={<RequireSession />}>
          <Route path="/dashboard" element={<p>dashboard page</p>} />
          <Route path="/onboarding" element={<p>onboarding page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireSession', () => {
  it('sends visitors without a token to sign in', () => {
    renderAt('/dashboard')
    expect(screen.getByText('sign-in page')).toBeInTheDocument()
    expect(accountApi.me).not.toHaveBeenCalled()
  })

  it('loads the account and opens the page', async () => {
    useAppStore.setState({ authToken: 'token' })
    vi.mocked(accountApi.me).mockResolvedValue(makeUser())
    renderAt('/dashboard')
    expect(await screen.findByText('dashboard page')).toBeInTheDocument()
  })

  it('sends accounts that have not finished onboarding to onboarding', async () => {
    useAppStore.setState({ authToken: 'token' })
    vi.mocked(accountApi.me).mockResolvedValue(makeUser({ onboarding_completed: false }))
    renderAt('/dashboard')
    expect(await screen.findByText('onboarding page')).toBeInTheDocument()
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { accountApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { httpError } from '../test/http'
import { AuthPage } from './AuthPage'

vi.mock('../lib/trackingApi', () => ({
  accountApi: { login: vi.fn(), register: vi.fn(), me: vi.fn(), updateProfile: vi.fn(), logout: vi.fn() },
}))
const api = vi.mocked(accountApi)
const en = messages.en

function renderAuth() {
  render(
    <MemoryRouter initialEntries={['/auth']}>
      <Routes>
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/dashboard" element={<p>dashboard page</p>} />
        <Route path="/onboarding" element={<p>onboarding page</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  useAppStore.setState({ language: 'en' })
  api.login.mockResolvedValue({ access: 'access-1', refresh: 'refresh-1' })
})

describe('AuthPage', () => {
  it('signs in, stores the tokens and opens the dashboard', async () => {
    api.me.mockResolvedValue(makeUser({ language: 'en' }))
    const user = renderAuth()
    await user.type(screen.getByLabelText(en.auth.username), 'sara')
    await user.type(screen.getByLabelText(en.auth.password, { exact: false }), 'long-password')
    await user.click(screen.getByRole('button', { name: en.auth.login }))

    expect(await screen.findByText('dashboard page')).toBeInTheDocument()
    expect(api.login).toHaveBeenCalledWith('sara', 'long-password')
    expect(useAppStore.getState()).toMatchObject({ authToken: 'access-1', refreshToken: 'refresh-1' })
    expect(useAppStore.getState().user?.username).toBe('sara')
  })

  it('creates an account in the language chosen on this screen, then starts onboarding', async () => {
    const fresh = makeUser({ language: 'fa', onboarding_completed: false })
    api.register.mockResolvedValue({} as never)
    api.me.mockResolvedValue(fresh)
    api.updateProfile.mockResolvedValue({ ...fresh.profile, language: 'en' })

    const user = renderAuth()
    await user.click(screen.getByRole('button', { name: en.auth.toRegister }))
    await user.type(screen.getByLabelText(en.auth.firstName), 'Sara')
    await user.type(screen.getByLabelText(en.auth.username), 'sara')
    await user.type(screen.getByLabelText(en.auth.password, { exact: false }), 'long-password')
    await user.click(screen.getByRole('button', { name: en.auth.register }))

    expect(await screen.findByText('onboarding page')).toBeInTheDocument()
    expect(api.register).toHaveBeenCalledWith({ username: 'sara', password: 'long-password', first_name: 'Sara', email: '' })
    expect(api.updateProfile).toHaveBeenCalledWith({ language: 'en' })
    expect(useAppStore.getState().language).toBe('en')
  })

  it('shows a clear message for a wrong password and stays signed out', async () => {
    api.login.mockRejectedValue(httpError(401))
    const user = renderAuth()
    await user.type(screen.getByLabelText(en.auth.username), 'sara')
    await user.type(screen.getByLabelText(en.auth.password, { exact: false }), 'wrong-password')
    await user.click(screen.getByRole('button', { name: en.auth.login }))

    expect(await screen.findByRole('alert')).toHaveTextContent(en.errors.invalidCredentials)
    expect(useAppStore.getState().authToken).toBe('')
  })

  it('shows the server reason when sign-up is refused', async () => {
    api.register.mockRejectedValue(httpError(400, { password: ['This password is too common.'] }))
    const user = renderAuth()
    await user.click(screen.getByRole('button', { name: en.auth.toRegister }))
    await user.type(screen.getByLabelText(en.auth.firstName), 'Sara')
    await user.type(screen.getByLabelText(en.auth.username), 'sara')
    await user.type(screen.getByLabelText(en.auth.password, { exact: false }), 'password1')
    await user.click(screen.getByRole('button', { name: en.auth.register }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This password is too common.')
    expect(api.login).not.toHaveBeenCalled()
  })
})

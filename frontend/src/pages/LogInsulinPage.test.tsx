import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { trackingApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { LogInsulinPage } from './LogInsulinPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 10, 17, 30))
  useAppStore.setState({ user: makeUser(), language: 'en' })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete window.DiacooNative
})

it.each([
  ['the reminded meal, however late it is', '/log/insulin?type=novorapid&meal=lunch', 8],
  ['the time of day without a meal', '/log/insulin?type=novorapid', 7],
])('suggests the NovoRapid dose of %s', (_, path, dose) => {
  render(<MemoryRouter initialEntries={[path]}><LogInsulinPage /></MemoryRouter>)
  expect(screen.getByRole('spinbutton')).toHaveValue(dose)
})

it('takes away the notification of the reminder once the dose is saved in the app', async () => {
  vi.setSystemTime(new Date(2026, 5, 10, 13, 40))
  vi.spyOn(trackingApi, 'create').mockResolvedValue({} as never)
  const native = { cancelAlarm: vi.fn(), scheduleAlarm: vi.fn() }
  window.DiacooNative = native as unknown as typeof window.DiacooNative
  render(<MemoryRouter initialEntries={['/log/insulin?type=novorapid']}><LogInsulinPage /></MemoryRouter>)
  expect(native.cancelAlarm).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: messages.en.insulin.submit }))
  await waitFor(() => expect(native.cancelAlarm.mock.calls).toEqual([['novorapid_lunch']]))
  expect(native.scheduleAlarm).toHaveBeenCalledOnce()
})

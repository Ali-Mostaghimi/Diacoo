import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { LogInsulinPage } from './LogInsulinPage'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 10, 17, 30))
  useAppStore.setState({ user: makeUser(), language: 'en' })
})
afterEach(() => vi.useRealTimers())

it.each([
  ['the reminded meal, however late it is', '/log/insulin?type=novorapid&meal=lunch', 8],
  ['the time of day without a meal', '/log/insulin?type=novorapid', 7],
])('suggests the NovoRapid dose of %s', (_, path, dose) => {
  render(<MemoryRouter initialEntries={[path]}><LogInsulinPage /></MemoryRouter>)
  expect(screen.getByRole('spinbutton')).toHaveValue(dose)
})

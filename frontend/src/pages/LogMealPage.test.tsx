import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { trackingApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { httpError } from '../test/http'
import { LogMealPage } from './LogMealPage'

const m = messages.en
const photo = new File(['photo'], 'lunch.jpg', { type: 'image/jpeg' })

beforeEach(() => {
  useAppStore.setState({ language: 'en' })
  URL.createObjectURL = vi.fn(() => 'blob:photo')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function open(path = '/log/meal') {
  render(<MemoryRouter initialEntries={[path]}><LogMealPage /></MemoryRouter>)
}

it.each([
  ['just before the usual time', 14, 16, '14:20'],
  ['after it', 14, 31, '14:31'],
  ['long before it', 13, 0, '13:00'],
])('starts from the right time when a reminded meal is logged %s', (_, hours, minutes, expected) => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 5, 10, hours, minutes))
  useAppStore.setState({ user: makeUser({ usual_meal_times: { lunch: '14:20' } }) })
  open('/log/meal?meal=lunch')
  expect(screen.getByText(expected)).toBeInTheDocument()
})

it('offers both the camera and the gallery', () => {
  open()
  expect(screen.getByLabelText(m.meal.takePhoto)).toHaveAttribute('capture', 'environment')
  expect(screen.getByLabelText(m.meal.fromGallery)).not.toHaveAttribute('capture')
})

it('asks for a photo instead of sending the meal without one', async () => {
  open()
  const create = vi.spyOn(trackingApi, 'create')
  await userEvent.click(screen.getByRole('button', { name: m.meal.submit }))
  expect(screen.getByRole('alert')).toHaveTextContent(m.meal.photoMissing)
  expect(create).not.toHaveBeenCalled()
})

it('keeps the same id when the same meal is sent again, and a new one after a change', async () => {
  open()
  const create = vi.spyOn(trackingApi, 'create').mockRejectedValue(httpError(503))
  await userEvent.upload(screen.getByLabelText(m.meal.takePhoto), photo)
  await screen.findByText(m.meal.photoChange)
  const submit = async (calls: number) => {
    await userEvent.click(screen.getByRole('button', { name: m.meal.submit }))
    await waitFor(() => expect(create).toHaveBeenCalledTimes(calls))
    await screen.findByRole('alert')
    return (create.mock.calls[calls - 1][1] as FormData).get('client_id')
  }
  const first = await submit(1)
  expect(await submit(2)).toBe(first)
  await userEvent.click(screen.getByRole('radio', { name: m.meal.types.snack }))
  await userEvent.click(screen.getByRole('radio', { name: m.meal.types.dinner }))
  await userEvent.click(screen.getByRole('radio', { name: '5' }))
  expect(await submit(3)).not.toBe(first)
})

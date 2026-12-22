import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { trackingApi } from '../lib/trackingApi'
import { useAppStore } from '../store/useAppStore'
import { httpError } from '../test/http'
import { LogMealPage } from './LogMealPage'

const m = messages.en
const photo = new File(['photo'], 'lunch.jpg', { type: 'image/jpeg' })

beforeEach(() => {
  useAppStore.setState({ language: 'en' })
  URL.createObjectURL = vi.fn(() => 'blob:photo')
  URL.revokeObjectURL = vi.fn()
  render(<MemoryRouter><LogMealPage /></MemoryRouter>)
})
afterEach(() => vi.restoreAllMocks())

it('offers both the camera and the gallery', () => {
  expect(screen.getByLabelText(m.meal.takePhoto)).toHaveAttribute('capture', 'environment')
  expect(screen.getByLabelText(m.meal.fromGallery)).not.toHaveAttribute('capture')
})

it('asks for a photo instead of sending the meal without one', async () => {
  const create = vi.spyOn(trackingApi, 'create')
  await userEvent.click(screen.getByRole('button', { name: m.meal.submit }))
  expect(screen.getByRole('alert')).toHaveTextContent(m.meal.photoMissing)
  expect(create).not.toHaveBeenCalled()
})

it('keeps the same id when the same meal is sent again, and a new one after a change', async () => {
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

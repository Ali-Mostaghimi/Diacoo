import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '../store/useAppStore'
import { TimePicker } from './TimePicker'

afterEach(() => vi.useRealTimers())

function setup(value = '07:30', language: 'fa' | 'en' = 'en') {
  useAppStore.setState({ language })
  const onChange = vi.fn()
  render(<TimePicker label="Wake-up time" value={value} onChange={onChange} />)
  return { onChange, user: userEvent.setup() }
}

describe('TimePicker', () => {
  it('shows the time in 24-hour form and in Persian digits for Persian', () => {
    setup('21:05', 'fa')
    expect(screen.getByRole('button', { name: 'Wake-up time' })).toHaveTextContent('۲۱:۰۵')
  })

  it('opens a sheet on the selected hour and minute', async () => {
    const { user } = setup('07:30')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))

    const dialog = screen.getByRole('dialog', { name: 'Wake-up time' })
    expect(within(dialog).getByRole('listbox', { name: 'Hour' })).toHaveFocus()
    expect(within(dialog).getByRole('option', { name: '07', selected: true })).toBeInTheDocument()
    expect(within(dialog).getByRole('option', { name: '30', selected: true })).toBeInTheDocument()
  })

  it('changes the hour with the arrow keys and saves on Done', async () => {
    const { user, onChange } = setup('07:30')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}')
    expect(screen.getByText('08:30')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onChange).toHaveBeenCalledWith('08:30')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Wake-up time' })).toHaveFocus()
  })

  it('picks a minute by tapping it', async () => {
    const { user, onChange } = setup('07:30')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))
    await user.click(screen.getByRole('option', { name: '45' }))
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onChange).toHaveBeenCalledWith('07:45')
  })

  it('stays within 00–23 at the ends of the wheel', async () => {
    const { user, onChange } = setup('22:00')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))
    await user.keyboard('{End}{ArrowDown}')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onChange).toHaveBeenCalledWith('23:00')
  })

  it('sets the current time with Now', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 0, 1, 14, 9))
    const { user, onChange } = setup('07:30')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))
    await user.click(screen.getByRole('button', { name: 'Now' }))
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(onChange).toHaveBeenCalledWith('14:09')
  })

  it.each([
    ['Escape', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    ['the close button', async (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Close' }))],
  ])('discards changes when closed with %s', async (_, close) => {
    const { user, onChange } = setup('07:30')
    await user.click(screen.getByRole('button', { name: 'Wake-up time' }))
    await user.keyboard('{ArrowDown}')
    await close(user)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

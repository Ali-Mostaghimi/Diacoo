import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '../store/useAppStore'
import { makeUser } from '../test/fixtures'
import { closeOutbox, ENTRY_SENT_EVENT, newClientId, refreshOutbox, saveToOutbox, useOutbox, watchOutbox } from './outbox'
import { accountApi } from './trackingApi'

function installBridge(result = 'ok') {
  const state = { entries: [] as unknown[], hasToken: true }
  const native = {
    enqueueEntry: vi.fn((raw: string) => {
      const { clientId, kind, fields } = JSON.parse(raw)
      if (result === 'ok') state.entries.push({ clientId, kind, date: fields.date, time: fields.time, rejected: false, error: null })
      return result
    }),
    outboxState: vi.fn(() => JSON.stringify(state)),
    setUploadToken: vi.fn(),
    clearUploadTokens: vi.fn(),
  }
  window.DiacooNative = native as unknown as typeof window.DiacooNative
  return { native, state }
}

const announce = (change: string) =>
  window.dispatchEvent(new CustomEvent('diacoo-native', { detail: { event: 'outboxChanged', payload: { change } } }))

beforeEach(() => {
  closeOutbox()
  useAppStore.setState({ user: makeUser() })
})
afterEach(() => {
  delete window.DiacooNative
  vi.restoreAllMocks()
})

describe('saveToOutbox', () => {
  it('hands the entry and its photo to the Android app', async () => {
    const { native } = installBridge()
    const image = new File(['abc'], 'lunch.jpg', { type: 'image/jpeg' })
    const id = newClientId()
    expect(await saveToOutbox('meal', id, { date: '2026-12-22', time: '13:00', carbs: 3, image })).toBe(true)
    expect(JSON.parse(native.enqueueEntry.mock.calls[0][0])).toEqual({
      clientId: id, userId: 1, kind: 'meal', path: '/api/tracking/meals/', language: 'fa',
      fields: { date: '2026-12-22', time: '13:00', carbs: 3 }, photo: btoa('abc'), photoType: 'image/jpeg',
    })
    expect(useOutbox.getState().entries).toHaveLength(1)
  })

  it('leaves the entry to the normal API in browsers, older apps and when storing fails', async () => {
    expect(await saveToOutbox('stress', newClientId(), {})).toBe(false)
    window.DiacooNative = {} as typeof window.DiacooNative
    expect(await saveToOutbox('stress', newClientId(), {})).toBe(false)
    installBridge('error')
    expect(await saveToOutbox('stress', newClientId(), {})).toBe(false)
  })
})

it('makes valid version 4 ids', () => {
  expect(newClientId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})

it('fetches an upload token when the app has none, without hammering the server', async () => {
  const { native, state } = installBridge()
  state.hasToken = false
  const request = vi.spyOn(accountApi, 'uploadToken').mockResolvedValue('upload-token')
  refreshOutbox()
  refreshOutbox()
  await vi.waitFor(() => expect(native.setUploadToken).toHaveBeenCalledWith('1', 'upload-token'))
  expect(request).toHaveBeenCalledOnce()
})

it('reloads pages for every sent entry and reports once all are sent', async () => {
  const { state } = installBridge()
  await saveToOutbox('activity', newClientId(), { date: '2026-12-22', time: '09:00' })
  await saveToOutbox('activity', newClientId(), { date: '2026-12-22', time: '10:00' })
  const onSent = vi.fn()
  const reload = vi.fn()
  const stop = watchOutbox(onSent)
  window.addEventListener(ENTRY_SENT_EVENT, reload)

  state.entries.shift()
  announce('sent')
  expect(onSent).not.toHaveBeenCalled()
  state.entries.shift()
  announce('sent')
  expect(onSent).toHaveBeenCalledOnce()
  expect(reload).toHaveBeenCalledTimes(2)

  stop()
  window.removeEventListener(ENTRY_SENT_EVENT, reload)
})

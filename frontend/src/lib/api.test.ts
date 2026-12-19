import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { messages } from '../i18n'
import { useAppStore } from '../store/useAppStore'
import { apiClient, getApiError } from './api'

const originalAdapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  const response = { data, status, statusText: '', headers: {}, config }
  if (status < 400) return Promise.resolve(response)
  return Promise.reject(new AxiosError('failed', String(status), config, null, response))
}

function errorWith(status: number, data: unknown = {}) {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
  return new AxiosError('failed', String(status), config, null, { data, status, statusText: '', headers: {}, config })
}

describe('getApiError', () => {
  it('explains network failures, bad sign-ins, throttling and server errors', () => {
    useAppStore.setState({ language: 'en' })
    expect(getApiError(new Error('offline'))).toBe(messages.en.errors.network)
    expect(getApiError(errorWith(401))).toBe(messages.en.errors.invalidCredentials)
    expect(getApiError(errorWith(429))).toBe(messages.en.errors.tooManyAttempts)
    expect(getApiError(errorWith(500))).toBe(messages.en.errors.generic)
  })

  it('shows the first validation message from the server', () => {
    expect(getApiError(errorWith(400, { password: ['Too common.', 'Too short.'] }))).toBe('Too common.')
    expect(getApiError(errorWith(400, { detail: 'Nope' }))).toBe('Nope')
    expect(getApiError(errorWith(400, {}))).toBe(messages.fa.errors.generic)
  })
})

describe('apiClient', () => {
  it('sends the token and the user language with every request', async () => {
    useAppStore.setState({ authToken: 'access-1', language: 'en' })
    const adapter = vi.fn<AxiosAdapter>((config) => respond(config, 200))
    apiClient.defaults.adapter = adapter

    await apiClient.get('/auth/me/')
    const headers = adapter.mock.calls[0][0].headers
    expect(headers.Authorization).toBe('Bearer access-1')
    expect(headers['Accept-Language']).toBe('en')
  })

  it('refreshes an expired token once and retries the request', async () => {
    useAppStore.setState({ authToken: 'old', refreshToken: 'refresh-1' })
    apiClient.defaults.adapter = (config) =>
      respond(config, config.headers.Authorization === 'Bearer new' ? 200 : 401, { ok: true })
    const refresh = vi.spyOn((await import('axios')).default, 'post')
      .mockResolvedValue({ data: { access: 'new', refresh: 'refresh-2' } })

    const response = await apiClient.get('/auth/me/')

    expect(response.data).toEqual({ ok: true })
    expect(refresh).toHaveBeenCalledWith('/api/auth/token/refresh/', { refresh: 'refresh-1' })
    expect(useAppStore.getState()).toMatchObject({ authToken: 'new', refreshToken: 'refresh-2' })
  })

  it('signs out and says so when the refresh token is no longer valid', async () => {
    useAppStore.setState({ authToken: 'old', refreshToken: 'revoked', language: 'en' })
    apiClient.defaults.adapter = (config) => respond(config, 401)
    vi.spyOn((await import('axios')).default, 'post').mockRejectedValue(errorWith(401))

    await expect(apiClient.get('/auth/me/')).rejects.toBeTruthy()
    expect(useAppStore.getState()).toMatchObject({ authToken: '', refreshToken: '' })
    expect(useAppStore.getState().toast?.message).toBe(messages.en.errors.sessionExpired)
  })
})

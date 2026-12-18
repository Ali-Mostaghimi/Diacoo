import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { messages } from '../i18n/messages'
import { useAppStore } from '../store/useAppStore'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
})

apiClient.interceptors.request.use((config) => {
  const { authToken, language } = useAppStore.getState()
  // Django answers validation errors in the user's language.
  config.headers['Accept-Language'] = language
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`
  return config
})

let refreshRequest: Promise<AxiosResponse<{ access: string; refresh?: string }>> | null = null

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
    const { refreshToken, setAuthTokens, logout, showToast, language } = useAppStore.getState()

    if (error.response?.status !== 401 || !request || request._retry || !refreshToken) {
      return Promise.reject(error)
    }

    request._retry = true
    try {
      refreshRequest ||= axios.post(
        `${apiClient.defaults.baseURL}/auth/token/refresh/`,
        { refresh: refreshToken },
      ).finally(() => { refreshRequest = null })
      const { data } = await refreshRequest
      setAuthTokens(data.access, data.refresh || refreshToken)
      request.headers = { ...request.headers, Authorization: `Bearer ${data.access}` }
      return apiClient(request)
    } catch (refreshError) {
      logout()
      showToast(messages[language].errors.sessionExpired, 'error')
      return Promise.reject(refreshError)
    }
  },
)

function firstMessage(value: unknown): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(firstMessage).find(Boolean)
  if (value && typeof value === 'object') return Object.values(value).map(firstMessage).find(Boolean)
  return undefined
}

/** Turns an API error into a message in the current language. */
export function getApiError(error: unknown) {
  const m = messages[useAppStore.getState().language]
  if (!axios.isAxiosError(error) || !error.response) return m.errors.network
  if (error.response.status === 401) return m.errors.invalidCredentials
  if (error.response.status === 429) return m.errors.tooManyAttempts
  if (error.response.status >= 500) return m.errors.generic
  return firstMessage(error.response.data) ?? m.errors.generic
}

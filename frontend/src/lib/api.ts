import axios, { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { useAppStore } from '../store/useAppStore'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
})

apiClient.interceptors.request.use((config) => {
  const token = useAppStore.getState().authToken

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

let refreshRequest: Promise<AxiosResponse<{ access: string; refresh?: string }>> | null = null

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined
    const { refreshToken, setAuthTokens, clearAuth } = useAppStore.getState()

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
      clearAuth()
      return Promise.reject(refreshError)
    }
  },
)

export function getApiError(error: unknown) {
  const data = axios.isAxiosError(error) ? error.response?.data as Record<string, unknown> | string | undefined : undefined
  if (!data) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کن.'
  if (typeof data === 'string') return data
  if (data.username) {
    const username = data.username
    const message = Array.isArray(username) ? username.flat().join(' ') : String(username)
    if (message.toLowerCase().includes('already exists')) return 'این نام کاربری قبلاً ثبت شده است.'
    return `نام کاربری معتبر نیست: ${message}`
  }
  if (data.password) return `رمز عبور معتبر نیست: ${Array.isArray(data.password) ? data.password.flat().join(' ') : String(data.password)}`
  if (data.detail === 'No active account found with the given credentials') {
    return 'نام کاربری یا رمز عبور اشتباه است.'
  }
  const first = Object.values(data).flat()[0]
  return typeof first === 'string' ? first : 'ذخیره اطلاعات انجام نشد.'
}

import axios from 'axios'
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

let refreshRequest = null

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config
    const { refreshToken, setAuthTokens, clearAuth } = useAppStore.getState()

    if (error.response?.status !== 401 || request?._retry || !refreshToken) {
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
      request.headers.Authorization = `Bearer ${data.access}`
      return apiClient(request)
    } catch (refreshError) {
      clearAuth()
      return Promise.reject(refreshError)
    }
  },
)

export function getApiError(error) {
  const data = error.response?.data
  if (!data) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کن.'
  if (typeof data === 'string') return data
  if (data.username) {
    const message = data.username.flat?.().join(' ') || String(data.username)
    if (message.toLowerCase().includes('already exists')) return 'این نام کاربری قبلاً ثبت شده است.'
    return `نام کاربری معتبر نیست: ${message}`
  }
  if (data.password) return `رمز عبور معتبر نیست: ${data.password.flat?.().join(' ') || data.password}`
  if (data.detail === 'No active account found with the given credentials') {
    return 'نام کاربری یا رمز عبور اشتباه است.'
  }
  const first = Object.values(data).flat()[0]
  return typeof first === 'string' ? first : 'ذخیره اطلاعات انجام نشد.'
}

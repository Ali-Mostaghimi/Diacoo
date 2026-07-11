import axios from 'axios'
import { useAppStore } from '../store/useAppStore'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = useAppStore.getState().authToken

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

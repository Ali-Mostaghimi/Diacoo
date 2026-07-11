import { apiClient } from './api'

type JsonPayload = Record<string, string | number | boolean | null>

export const trackingApi = {
  glucose: (data: JsonPayload) => apiClient.post('/tracking/glucose-readings/', data),
  meal: (data: FormData) => apiClient.post('/tracking/meals/', data),
  insulin: (data: JsonPayload) => apiClient.post('/tracking/insulin-doses/', data),
  activity: (data: JsonPayload) => apiClient.post('/tracking/activities/', data),
  stress: (data: JsonPayload) => apiClient.post('/tracking/stress-entries/', data),
  profile: (data: JsonPayload) => apiClient.patch('/users/profile/', data),
}

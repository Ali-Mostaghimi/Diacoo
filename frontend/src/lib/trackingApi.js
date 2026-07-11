import { apiClient } from './api'

export const trackingApi = {
  glucose: (data) => apiClient.post('/tracking/glucose-readings/', data),
  meal: (data) => apiClient.post('/tracking/meals/', data),
  insulin: (data) => apiClient.post('/tracking/insulin-doses/', data),
  activity: (data) => apiClient.post('/tracking/activities/', data),
  stress: (data) => apiClient.post('/tracking/stress-entries/', data),
  profile: (data) => apiClient.patch('/users/profile/', data),
}

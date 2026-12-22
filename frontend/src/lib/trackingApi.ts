import type { CurrentUser, EntryByKind, EntryKind, Profile } from '../types'
import { apiClient } from './api'

export const endpoints: Record<EntryKind, string> = {
  glucose: '/tracking/glucose-readings/',
  meal: '/tracking/meals/',
  insulin: '/tracking/insulin-doses/',
  activity: '/tracking/activities/',
  stress: '/tracking/stress-entries/',
}

type Payload = Record<string, unknown> | FormData
type DateRange = { date_from?: string; date_to?: string }

export const trackingApi = {
  list: async <K extends EntryKind>(kind: K, range: DateRange = {}) =>
    (await apiClient.get<EntryByKind[K][]>(endpoints[kind], { params: range })).data,
  get: async <K extends EntryKind>(kind: K, id: number | string) =>
    (await apiClient.get<EntryByKind[K]>(`${endpoints[kind]}${id}/`)).data,
  create: <K extends EntryKind>(kind: K, data: Payload) => apiClient.post<EntryByKind[K]>(endpoints[kind], data),
  update: <K extends EntryKind>(kind: K, id: number | string, data: Payload) =>
    apiClient.patch<EntryByKind[K]>(`${endpoints[kind]}${id}/`, data),
  remove: (kind: EntryKind, id: number) => apiClient.delete(`${endpoints[kind]}${id}/`),
}

export const accountApi = {
  me: async () => (await apiClient.get<CurrentUser>('/auth/me/')).data,
  updateProfile: async (data: Partial<Profile>) => (await apiClient.patch<Profile>('/users/profile/', data)).data,
  login: async (username: string, password: string) =>
    (await apiClient.post<{ access: string; refresh: string }>('/auth/token/', { username, password })).data,
  /** A token that can only add entries, for uploads by the Android app in the background. */
  uploadToken: async () => (await apiClient.post<{ token: string }>('/auth/upload-token/')).data.token,
  /** Revokes the refresh token on the server. Sign-out goes on even if this fails. */
  logout: (refresh: string) => apiClient.post('/auth/logout/', { refresh }).catch(() => undefined),
  register: (data: { username: string; password: string; first_name: string; email: string }) =>
    apiClient.post('/auth/register/', data),
}

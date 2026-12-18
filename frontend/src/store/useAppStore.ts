import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CurrentUser } from '../types'

export type Language = 'fa' | 'en'
export type ThemePreference = 'system' | 'light' | 'dark'
export type Toast = { id: number; message: string; tone: 'success' | 'error' }

type AppState = {
  authToken: string
  refreshToken: string
  language: Language
  theme: ThemePreference
  /** The signed-in user, loaded from the API. Never persisted on the device. */
  user: CurrentUser | null
  toast: Toast | null
  setAuthTokens: (authToken: string, refreshToken: string) => void
  setUser: (user: CurrentUser | null) => void
  logout: () => void
  setLanguage: (language: Language) => void
  setTheme: (theme: ThemePreference) => void
  showToast: (message: string, tone?: Toast['tone']) => void
  dismissToast: () => void
}

function detectLanguage(): Language {
  if (typeof navigator === 'undefined') return 'fa'
  return navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'fa'
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      authToken: '',
      refreshToken: '',
      language: detectLanguage(),
      theme: 'system',
      user: null,
      toast: null,
      setAuthTokens: (authToken, refreshToken) => set({ authToken, refreshToken }),
      setUser: (user) => set(user ? { user, language: user.profile.language } : { user }),
      logout: () => set({ authToken: '', refreshToken: '', user: null }),
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      showToast: (message, tone = 'success') => set({ toast: { id: Date.now(), message, tone } }),
      dismissToast: () => set({ toast: null }),
    }),
    {
      name: 'diacoo-app-store',
      version: 2,
      // Earlier versions kept the daily routine on the device, shared by every
      // account that signed in there. It now lives on the server per user.
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<AppState>
        return {
          authToken: state.authToken ?? '',
          refreshToken: state.refreshToken ?? '',
          language: state.language ?? detectLanguage(),
          theme: state.theme ?? 'system',
        } as AppState
      },
      partialize: (state) => ({
        authToken: state.authToken,
        refreshToken: state.refreshToken,
        language: state.language,
        theme: state.theme,
      }),
    },
  ),
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ProfileDraft } from '../types'

type BridgeStatus = 'android-bridge' | 'browser-fallback'

type AppState = {
  authToken: string
  refreshToken: string
  bridgeStatus: BridgeStatus
  profileDraft: ProfileDraft
  setAuthToken: (authToken: string) => void
  setAuthTokens: (authToken: string, refreshToken: string) => void
  clearAuth: () => void
  setBridgeStatus: (bridgeStatus: BridgeStatus) => void
  setProfileField: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void
}

const defaultProfile = {
  wakeTime: '07:00',
  sleepTime: '23:00',
  breakfastTime: '08:00',
  lunchTime: '13:00',
  dinnerTime: '20:00',
  lantusTime: '22:00',
  morningStressTime: '10:30',
  eveningStressTime: '18:30',
  lantusDose: '14',
  novorapidBreakfastDose: '6',
  novorapidLunchDose: '8',
  novorapidDinnerDose: '7',
  timezone: 'Asia/Tehran',
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      authToken: '',
      refreshToken: '',
      bridgeStatus: 'browser-fallback',
      profileDraft: defaultProfile,
      setAuthToken: (authToken) => set({ authToken }),
      setAuthTokens: (authToken, refreshToken) => set({ authToken, refreshToken }),
      clearAuth: () => set({ authToken: '', refreshToken: '' }),
      setBridgeStatus: (bridgeStatus) => set({ bridgeStatus }),
      setProfileField: (field, value) =>
        set((state) => ({
          profileDraft: {
            ...state.profileDraft,
            [field]: value,
          },
        })),
    }),
    {
      name: 'diacoo-app-store',
      partialize: (state) => ({
        authToken: state.authToken,
        refreshToken: state.refreshToken,
        bridgeStatus: state.bridgeStatus,
        profileDraft: state.profileDraft,
      }),
    },
  ),
)

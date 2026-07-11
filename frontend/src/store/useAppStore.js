import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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

export const useAppStore = create(
  persist(
    (set) => ({
      authToken: '',
      bridgeStatus: 'browser-fallback',
      profileDraft: defaultProfile,
      setAuthToken: (authToken) => set({ authToken }),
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
        bridgeStatus: state.bridgeStatus,
        profileDraft: state.profileDraft,
      }),
    },
  ),
)

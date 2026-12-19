import { describe, expect, it } from 'vitest'
import { makeUser } from '../test/fixtures'
import { useAppStore } from './useAppStore'

describe('useAppStore', () => {
  it('takes the language from the signed-in account', () => {
    useAppStore.getState().setUser(makeUser({ language: 'en' }))
    expect(useAppStore.getState().language).toBe('en')
  })

  it('forgets tokens and the user on logout but keeps device preferences', () => {
    const store = useAppStore.getState()
    store.setAuthTokens('access', 'refresh')
    store.setUser(makeUser())
    store.setTheme('dark')
    useAppStore.getState().logout()
    expect(useAppStore.getState()).toMatchObject({ authToken: '', refreshToken: '', user: null, theme: 'dark' })
  })

  it('never stores the user profile on the device', () => {
    const store = useAppStore.getState()
    store.setAuthTokens('access', 'refresh')
    store.setUser(makeUser())
    const saved = JSON.parse(window.localStorage.getItem('diacoo-app-store')!)
    expect(Object.keys(saved.state).sort()).toEqual(['authToken', 'language', 'refreshToken', 'theme'])
  })

  it('drops the routine that version 1 kept on the device', async () => {
    window.localStorage.setItem('diacoo-app-store', JSON.stringify({
      version: 1,
      state: { authToken: 'kept', refreshToken: 'kept-too', language: 'en', profileDraft: { wake_time: '06:00' } },
    }))
    await useAppStore.persist.rehydrate()
    const state = useAppStore.getState() as unknown as Record<string, unknown>
    expect(state).toMatchObject({ authToken: 'kept', refreshToken: 'kept-too', language: 'en', theme: 'system' })
    expect(state.profileDraft).toBeUndefined()
  })
})

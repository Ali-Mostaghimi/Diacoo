import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { messages } from '../src/i18n/messages'

export { messages }
export type Language = 'fa' | 'en'

let counter = 0

/** A unique username and a password that passes the server's checks. */
export function newCredentials(prefix = 'e2e') {
  counter += 1
  const suffix = `${Date.now().toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`
  return { username: `${prefix}_${suffix}`, password: `Diacoo-${suffix}-pass!` }
}

/** Sets the device preferences before the app first loads. */
export async function openApp(page: Page, language: Language, theme: 'light' | 'dark' = 'light', tokens = { access: '', refresh: '' }, path = '/') {
  await page.goto('/')
  await page.evaluate(([state]) => localStorage.setItem('diacoo-app-store', JSON.stringify({ state, version: 2 })), [
    { authToken: tokens.access, refreshToken: tokens.refresh, language, theme },
  ] as const)
  // A new query string forces a full page load, so the app starts with these
  // settings already in place instead of reacting to a hash change first.
  await page.goto(`/?boot=${Date.now()}#${path}`)
}

export type Account = { username: string; password: string; access: string; refresh: string }

/** Creates an account through the API, with onboarding already done. */
export async function createAccount(request: APIRequestContext, language: Language, firstName = 'Test'): Promise<Account> {
  const credentials = newCredentials()
  const registered = await request.post('/api/auth/register/', { data: { ...credentials, first_name: firstName } })
  expect(registered.status(), await registered.text()).toBe(201)
  const tokens = await (await request.post('/api/auth/token/', { data: credentials })).json()
  const profile = await request.patch('/api/users/profile/', {
    headers: { Authorization: `Bearer ${tokens.access}` },
    data: { language, onboarding_completed: true },
  })
  expect(profile.ok()).toBe(true)
  return { ...credentials, access: tokens.access, refresh: tokens.refresh }
}

/** Opens the app signed in as the account. */
export async function signIn(page: Page, account: Account, language: Language, path = '/dashboard', theme: 'light' | 'dark' = 'light') {
  await openApp(page, language, theme, { access: account.access, refresh: account.refresh }, path)
}

export function authHeaders(account: Account) {
  return { Authorization: `Bearer ${account.access}` }
}

/** A real 2×2 PNG, enough for the server's image check. */
export const tinyPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNgYPj/n4GBgQFEMDAwAAAmFAT9U/5DLQAAAABJRU5ErkJggg==',
  'base64',
)

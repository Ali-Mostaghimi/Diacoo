import { expect, test } from '@playwright/test'
import { messages, newCredentials, openApp } from './helpers'

const fa = messages.fa

test('a new user signs up, sets a routine, and signs out', async ({ page, request }) => {
  const { username, password } = newCredentials('signup')
  await openApp(page, 'fa', 'light', undefined, '/auth')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  await page.getByRole('button', { name: fa.auth.toRegister }).click()
  await page.getByLabel(fa.auth.firstName, { exact: true }).fill('سارا')
  await page.getByLabel(fa.auth.username, { exact: true }).fill(username)
  await page.getByLabel(fa.auth.password, { exact: false }).fill(password)
  await page.getByRole('button', { name: fa.auth.register }).click()
  await expect(page).toHaveURL(/#\/onboarding/)

  // Move the wake-up time from 07:00 to 08:00 with the app's time picker.
  await page.getByRole('button', { name: fa.onboarding.wake }).click()
  const picker = page.getByRole('dialog', { name: fa.onboarding.wake })
  await picker.getByRole('listbox', { name: fa.timePicker.hour }).getByRole('option', { name: '۰۸' }).click()
  await expect(picker.locator('.time-preview')).toHaveText('۰۸:۰۰')
  await picker.getByRole('button', { name: fa.timePicker.done }).click()
  await expect(page.getByRole('button', { name: fa.onboarding.wake })).toContainText('۰۸:۰۰')

  for (let step = 0; step < 3; step += 1) await page.getByRole('button', { name: fa.common.continue }).click()
  await page.getByRole('button', { name: fa.onboarding.finish }).click()
  await expect(page).toHaveURL(/#\/dashboard/)
  await expect(page.getByText('سارا', { exact: false }).first()).toBeVisible()

  const { authToken, refreshToken } = await page.evaluate(() => JSON.parse(localStorage.getItem('diacoo-app-store')!).state)
  const me = await (await request.get('/api/auth/me/', { headers: { Authorization: `Bearer ${authToken}` } })).json()
  expect(me.profile).toMatchObject({ wake_time: '08:00:00', onboarding_completed: true, language: 'fa' })

  await page.getByRole('navigation', { name: fa.nav.main }).getByRole('link', { name: fa.nav.profile }).click()
  await page.getByRole('button', { name: fa.profile.logout }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: fa.profile.logout }).click()
  await expect(page).toHaveURL(/#\/auth/)

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('diacoo-app-store')!).state)
  expect(stored).toMatchObject({ authToken: '', refreshToken: '' })
  // Signing out revoked the refresh token on the server too.
  await expect.poll(async () => (await request.post('/api/auth/token/refresh/', { data: { refresh: refreshToken } })).status()).toBe(401)
})

test('a wrong password shows a clear message', async ({ page }) => {
  await openApp(page, 'fa', 'light', undefined, '/auth')
  await page.getByLabel(fa.auth.username, { exact: true }).fill('nobody_here')
  await page.getByLabel(fa.auth.password, { exact: false }).fill('not-the-password')
  await page.getByRole('button', { name: fa.auth.login }).click()
  await expect(page.getByRole('alert')).toHaveText(fa.errors.invalidCredentials)
})

test('sign-up refuses a weak password with the reason', async ({ page }) => {
  const { username } = newCredentials('weak')
  await openApp(page, 'en', 'light', undefined, '/auth')
  await page.getByRole('button', { name: messages.en.auth.toRegister }).click()
  await page.getByLabel(messages.en.auth.firstName, { exact: true }).fill('Weak')
  await page.getByLabel(messages.en.auth.username, { exact: true }).fill(username)
  await page.getByLabel(messages.en.auth.password, { exact: false }).fill('12345678')
  await page.getByRole('button', { name: messages.en.auth.register }).click()
  await expect(page.getByRole('alert')).toContainText(/common|numeric/i)
  await expect(page).toHaveURL(/#\/auth/)
})

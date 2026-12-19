import { expect, test } from '@playwright/test'
import { authHeaders, createAccount, messages, signIn } from './helpers'

test("one user never sees another user's data", async ({ page, request }) => {
  const sara = await createAccount(request, 'fa', 'سارا')
  const john = await createAccount(request, 'en', 'John')
  const reading = await (await request.post('/api/tracking/glucose-readings/', {
    headers: authHeaders(sara),
    data: { date: new Date().toISOString().slice(0, 10), time: '09:00', value: 211, tag: 'after_breakfast' },
  })).json()

  await signIn(page, john, 'en', '/dashboard', 'dark')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByText(messages.en.dashboard.noReading)).toBeVisible()
  await page.getByRole('link', { name: messages.en.nav.history }).click()
  await expect(page.getByText(messages.en.history.empty)).toBeVisible()

  // Not even with the entry's id.
  const peek = await request.get(`/api/tracking/glucose-readings/${reading.id}/`, { headers: authHeaders(john) })
  expect(peek.status()).toBe(404)
  const overwrite = await request.patch(`/api/tracking/glucose-readings/${reading.id}/`, { headers: authHeaders(john), data: { value: 90 } })
  expect(overwrite.status()).toBe(404)
})

test('the language choice is saved to the account', async ({ page, request }) => {
  const john = await createAccount(request, 'en', 'John')
  await signIn(page, john, 'en', '/profile')
  await page.getByRole('radio', { name: 'فارسی' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect.poll(async () => (await (await request.get('/api/auth/me/', { headers: authHeaders(john) })).json()).profile.language).toBe('fa')
})

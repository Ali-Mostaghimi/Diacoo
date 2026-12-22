import { expect, test } from '@playwright/test'
import { authHeaders, createAccount, messages, signIn, tinyPng } from './helpers'

const en = messages.en

test('logs, edits and deletes a glucose reading', async ({ page, request }) => {
  const account = await createAccount(request, 'en', 'Lena')
  await signIn(page, account, 'en', '/log/glucose?tag=before_dinner')

  await page.locator('.value-input input').fill('132')
  await page.locator('button.form-submit').click()
  await expect(page).toHaveURL(/#\/dashboard/)
  await expect(page.getByText(en.glucose.saved)).toBeVisible()
  await expect(page.locator('main')).toContainText('132')

  await page.getByRole('link', { name: en.nav.history }).click()
  await page.getByRole('link', { name: /^Edit: 132/ }).click()
  await expect(page.locator('.value-input input')).toHaveValue('132')
  await page.locator('.value-input input').fill('150')
  await page.locator('button.form-submit').click()
  await expect(page).toHaveURL(/#\/history/)
  await expect(page.getByRole('link', { name: /^Edit: 150/ })).toBeVisible()

  await page.getByRole('button', { name: /^Delete: 150/ }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: en.common.delete }).click()
  await expect(page.getByText(en.history.empty)).toBeVisible()
  const left = await (await request.get('/api/tracking/glucose-readings/', { headers: authHeaders(account) })).json()
  expect(left).toEqual([])
})

test('logs a meal with a photo that only a signed link can open', async ({ page, request }) => {
  const account = await createAccount(request, 'en', 'Lena')
  await signIn(page, account, 'en', '/log/meal')

  await page.getByLabel(en.meal.fromGallery).setInputFiles({ name: 'lunch.png', mimeType: 'image/png', buffer: tinyPng })
  await expect(page.getByText(en.meal.photoChange)).toBeVisible()
  await page.locator('button.form-submit').click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page).toHaveURL(/#\/dashboard/)
  await expect(page.getByText(en.meal.saved)).toBeVisible()

  const [meal] = await (await request.get('/api/tracking/meals/', { headers: authHeaders(account) })).json()
  expect(meal.image).toMatch(/^\/api\/tracking\/media\/.+\/$/)
  const photo = await request.get(meal.image)
  expect(photo.status()).toBe(200)
  expect(photo.headers()['content-type']).toBe('image/png')
  expect((await request.get(meal.image.replace(/.{4}\/$/, 'xxxx/'))).status()).toBe(404)

  // Editing shows the stored photo through its signed link.
  await page.goto(`/#/log/meal?id=${meal.id}`)
  await expect(page.locator('.photo-dropzone img')).toHaveAttribute('src', /\/api\/tracking\/media\//)
})

test('refuses a photo over the size limit before uploading', async ({ page, request }) => {
  const account = await createAccount(request, 'en')
  await signIn(page, account, 'en', '/log/meal')
  await page.getByLabel(en.meal.fromGallery).setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.alloc(11 * 1024 * 1024) })
  await expect(page.getByText('The photo must be smaller than 10 MB.')).toBeVisible()
})

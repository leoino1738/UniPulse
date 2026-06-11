import { test, expect } from '@playwright/test'
import { registerNewUser, login } from './helpers'

test('a new user can register and then log in', async ({ page }) => {
  // Register → lands on the dashboard.
  const creds = await registerNewUser(page)

  // Log out by clearing the session, then sign back in with the same creds.
  await page.context().clearCookies()
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 }) // protected route bounces to /auth

  await login(page, creds)
  await expect(page).toHaveURL(/\/dashboard/)
})

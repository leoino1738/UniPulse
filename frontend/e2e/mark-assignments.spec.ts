import { test, expect } from '@playwright/test'
import { registerNewUser, createCourse } from './helpers'

test('submit an assignment and receive AI feedback', async ({ page }) => {
  await registerNewUser(page)
  await createCourse(page, 'MRK101', 'Marking Course')

  await page.goto('/mark-assignments')

  // Open the submit modal (the hero/CTA button).
  await page.getByRole('button', { name: 'Submit for marking' }).first().click()

  await page.getByPlaceholder('e.g. Essay 2 — Market failure').fill('Essay on externalities')
  await page
    .getByPlaceholder('Paste your assignment text here…')
    .fill(
      'Market failure occurs when the allocation of goods is inefficient. ' +
        'Externalities, public goods and information asymmetry are common causes. ',
    )

  // Submit (the form button inside the modal).
  await page.locator('form button[type="submit"]').click()

  // The stubbed marker returns a rubric-scored result that renders in the panel.
  await expect(page.getByText('Overall comments')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('Rubric breakdown')).toBeVisible()
})

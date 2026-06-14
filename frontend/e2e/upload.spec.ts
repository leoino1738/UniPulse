import { test, expect } from '@playwright/test'
import { registerNewUser, createCourse } from './helpers'

test('upload a document and watch it reach Ready', async ({ page }) => {
  await registerNewUser(page)
  await createCourse(page, 'UPL101', 'Upload Course')

  await page.goto('/library')

  // Open the upload modal and pick the fixture (course auto-selects once loaded).
  await page.getByRole('button', { name: 'Upload', exact: true }).click()
  await page.locator('input[type="file"]').setInputFiles('e2e/fixtures/sample.docx')

  // The material surfaces in the library...
  await expect(page.getByText('sample.docx')).toBeVisible({ timeout: 15_000 })

  // ...and the processing pipeline (MinIO download → parse → stubbed summary)
  // drives it to completion. The status pill polls every few seconds.
  await expect(page.getByText('Ready')).toBeVisible({ timeout: 30_000 })
})

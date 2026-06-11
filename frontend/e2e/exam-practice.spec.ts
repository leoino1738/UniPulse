import { test, expect } from '@playwright/test'
import { registerNewUser, createCourse, uploadAndProcess } from './helpers'

test('configure an exam, generate a paper, sit it and submit', async ({ page }) => {
  await registerNewUser(page)
  const courseId = await createCourse(page, 'EXM101', 'Exam Course')
  await uploadAndProcess(page, courseId)

  await page.goto('/exam-practice')

  // Pick the source material from the dropdown.
  await page.getByText('Select source materials').click()
  await page.getByText('sample.docx').click()

  // Generate the paper (config defaults are fine).
  await page.getByRole('button', { name: /Generate Exam/i }).click()
  await expect(page.getByText(/Generated exam ready/i)).toBeVisible({ timeout: 25_000 })

  // Sit the exam, then submit (unanswered is fine — confirm "Submit anyway").
  await page.getByRole('button', { name: /Start Exam/i }).click()
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await page.getByRole('button', { name: 'Submit anyway' }).click()

  // The stubbed marker returns a graded result.
  await expect(page.getByText('Score', { exact: true })).toBeVisible({ timeout: 25_000 })
})

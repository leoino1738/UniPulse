import { test, expect } from '@playwright/test'
import { registerNewUser, createCourse, uploadAndProcess } from './helpers'

test('generate practice questions from a material and attempt one', async ({ page }) => {
  await registerNewUser(page)
  const courseId = await createCourse(page, 'PRC101', 'Practice Course')
  const materialId = await uploadAndProcess(page, courseId)

  await page.goto('/practice')

  // Open the generate modal.
  await page.getByRole('button', { name: 'Create Practice Set' }).click()

  // Pick the class, then the source material. The material <select> only renders
  // once the course's materials have loaded, so address it by index (Class,
  // Difficulty, Source material) — selectOption waits for it to appear.
  await page.locator('select').first().selectOption(String(courseId))
  await page.locator('select').nth(2).selectOption(String(materialId))
  await page.getByRole('button', { name: 'Generate set' }).click()

  // A question renders. Answer it (MC option or written), then submit.
  const writtenAnswer = page.getByPlaceholder(/Type your answer here|Write a detailed response/)
  const optionButton = page.getByRole('button', { name: /^[A-D]\./ })

  await expect(optionButton.first().or(writtenAnswer)).toBeVisible({ timeout: 20_000 })
  if (await writtenAnswer.isVisible()) {
    await writtenAnswer.fill('Photosynthesis converts light energy into chemical energy in chloroplasts.')
  } else {
    await optionButton.first().click()
  }

  await page.getByRole('button', { name: 'Submit answer' }).click()

  // The answer is scored (locally for MC, via the stubbed scorer for written),
  // and the session advances past the question.
  await expect(page.getByRole('button', { name: 'Submit answer' })).toBeHidden({ timeout: 20_000 })
})

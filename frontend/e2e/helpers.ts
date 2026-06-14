import { Page, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sample.docx')

let counter = 0

export function uniqueEmail(): string {
  counter += 1
  return `e2e_${Date.now()}_${counter}@uni.edu.au`
}

export interface Creds {
  email: string
  password: string
}

/** Register a brand-new user through the UI and land on the dashboard. */
export async function registerNewUser(page: Page): Promise<Creds> {
  const email = uniqueEmail()
  const password = 'securepass123'

  await page.goto('/auth')
  // Default mode is "login"; the toggle labelled "Create Account" is unique there.
  await page.getByRole('button', { name: 'Create Account' }).click()

  await page.getByPlaceholder('Jane Smith').fill('E2E User')
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.locator('button[type="submit"]').click()

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })
  return { email, password }
}

/** Log in an existing user through the UI. */
export async function login(page: Page, { email, password }: Creds): Promise<void> {
  await page.goto('/auth')
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill(password)
  await page.locator('button[type="submit"]').click()
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 })
}

/** Create a course via the API using the page's authenticated cookies. */
export async function createCourse(
  page: Page,
  code = 'TST101',
  name = 'E2E Test Course',
): Promise<number> {
  const res = await page.request.post('/api/courses/', {
    data: { name, code, university: 'UNSW', semester: '2026-T1' },
  })
  expect(res.ok()).toBeTruthy()
  return (await res.json()).id
}

/**
 * Upload the DOCX fixture via the API and wait until processing completes
 * (MinIO download → parse → stubbed summary). Returns the material id.
 */
export async function uploadAndProcess(page: Page, courseId: number): Promise<number> {
  const res = await page.request.post('/api/content/upload', {
    multipart: {
      course_id: String(courseId),
      file: { name: 'sample.docx', mimeType: DOCX_MIME, buffer: readFileSync(FIXTURE) },
    },
  })
  expect(res.ok()).toBeTruthy()
  const materialId = (await res.json()).id

  await expect
    .poll(
      async () => {
        const s = await page.request.get(`/api/content/${materialId}/status`)
        return (await s.json()).processing_status
      },
      { timeout: 30_000, intervals: [500, 1000, 2000] },
    )
    .toBe('completed')

  return materialId
}

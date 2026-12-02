import { expect, test } from "@playwright/test"

test("landing page renders", async ({ page }) => {
  const response = await page.goto("/")
  expect(response?.status()).toBe(200)
  await expect(page).toHaveTitle(/open financr/i)
})

test("dashboard requires authentication", async ({ page }) => {
  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/login/)
})

test("login page renders the credentials form", async ({ page }) => {
  await page.goto("/login")
  await expect(page.locator("#email")).toBeVisible()
  await expect(page.locator("#password")).toBeVisible()
})

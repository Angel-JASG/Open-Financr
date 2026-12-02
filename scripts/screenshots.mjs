// Regenerate the README screenshots.
//
// Usage (with the app running and the demo seed applied):
//   BASE_URL=http://localhost:3000 DEMO_EMAIL=admin@openfinancr.com DEMO_PASSWORD=admin123 node scripts/screenshots.mjs
import { chromium } from "@playwright/test"

const base = process.env.BASE_URL ?? "http://localhost:3000"
const email = process.env.DEMO_EMAIL ?? "admin@openfinancr.com"
const password = process.env.DEMO_PASSWORD ?? "admin123"
const out = "docs/screenshots"

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: "dark",
})
const page = await context.newPage()

await page.goto(`${base}/login`, { waitUntil: "networkidle" })
await page.fill("#email", email)
await page.fill("#password", password)
await page.click('button[type="submit"]')
await page.waitForURL(/\/dashboard/, { timeout: 20_000 })
await page.waitForTimeout(2000)

const shots = [
  ["dashboard-home", "/dashboard"],
  ["transactions", "/dashboard/transactions"],
  ["accounts-list", "/dashboard/accounts"],
  ["research", "/dashboard/research"],
]

for (const [name, path] of shots) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${out}/${name}.png` })
  console.log(`wrote ${out}/${name}.png`)
}

await browser.close()

import type { Prisma } from "@/generated/prisma/client"

type Client = Prisma.TransactionClient
type Rule = { pattern: string; categoryId: string }

/** First rule whose pattern appears in the description (case-insensitive) wins. */
export function firstMatchingRule(rules: Rule[], description: string | null | undefined): string | undefined {
  if (!description) return undefined
  const lower = description.toLowerCase()
  return rules.find((r) => lower.includes(r.pattern.toLowerCase()))?.categoryId
}

export async function matchCategoryRule(
  orgId: string,
  description: string | null | undefined,
  client?: Client,
): Promise<string | undefined> {
  if (!description) return undefined
  // Lazy import so the pure matcher stays usable (and testable) without a DB.
  const db = client ?? (await import("./prisma")).prisma
  const rules = await db.categoryRule.findMany({
    where: { organizationId: orgId },
    select: { pattern: true, categoryId: true },
  })
  return firstMatchingRule(rules, description)
}

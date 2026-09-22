-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "initialBalance" DECIMAL(65,30) NOT NULL DEFAULT 0;

-- Backfill: opening balance = current balance - net of existing transactions,
-- so the derived balance (initialBalance + transactions) equals the old balance.
UPDATE "Account" a
SET "initialBalance" = a."balance" - COALESCE((
  SELECT SUM(CASE WHEN t."type" = 'income' THEN t."amount" ELSE -t."amount" END)
  FROM "Transaction" t
  WHERE t."accountId" = a."id"
), 0);

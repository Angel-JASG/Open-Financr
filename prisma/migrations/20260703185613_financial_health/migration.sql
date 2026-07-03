-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "debtType" TEXT,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "emergencyFundMonths" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "riskProfile" TEXT;

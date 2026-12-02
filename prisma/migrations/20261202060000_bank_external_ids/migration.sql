-- AlterTable
ALTER TABLE "Account" ADD COLUMN     "externalId" TEXT;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "externalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Account_organizationId_externalId_key" ON "Account"("organizationId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_organizationId_accountId_externalId_key" ON "Transaction"("organizationId", "accountId", "externalId");

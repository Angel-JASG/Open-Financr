-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "stockProvider" TEXT,
ADD COLUMN     "stockProviderKey" TEXT;

-- CreateTable
CREATE TABLE "Company" (
    "id" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "exchange" TEXT,
    "sector" TEXT,
    "country" TEXT NOT NULL DEFAULT 'US',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "website" TEXT,
    "description" TEXT NOT NULL DEFAULT '',
    "ceo" TEXT,
    "employees" INTEGER,
    "moatScore" INTEGER NOT NULL DEFAULT 0,
    "isWatchlist" BOOLEAN NOT NULL DEFAULT true,
    "price" DECIMAL(65,30),
    "peRatio" DECIMAL(65,30),
    "sectorPe" DECIMAL(65,30),
    "priceToFcf" DECIMAL(65,30),
    "lastQuoteAt" TIMESTAMP(3),
    "organizationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyFinancial" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "revenue" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "netIncome" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "fcf" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "ebitda" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "debt" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "cash" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "equity" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "currentAssets" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "currentLiabilities" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "shares" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "dividendPerShare" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyFinancial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyEnv" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "competitors" TEXT,
    "marketShare" DECIMAL(65,30),
    "dependence" TEXT,
    "regulationRisk" INTEGER NOT NULL DEFAULT 0,
    "keyInvestors" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyEnv_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanySentiment" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "glassdoor" DECIMAL(65,30),
    "productScore" INTEGER,
    "analystBuyPct" INTEGER,
    "targetPrice" DECIMAL(65,30),
    "hype" INTEGER NOT NULL DEFAULT 0,
    "shortInterest" DECIMAL(65,30),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanySentiment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyThesis" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "thesis" TEXT NOT NULL DEFAULT '',
    "risks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "invalidation" TEXT,
    "fairPrice" DECIMAL(65,30),
    "entryPrice" DECIMAL(65,30),
    "stopLoss" DECIMAL(65,30),
    "takeProfit" DECIMAL(65,30),
    "positionPct" DECIMAL(65,30),
    "decision" TEXT NOT NULL DEFAULT 'watch',
    "nextReviewAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyThesis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StockPosition" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "accountId" TEXT,
    "shares" DECIMAL(65,30) NOT NULL,
    "purchasePrice" DECIMAL(65,30) NOT NULL,
    "purchaseCurrency" TEXT NOT NULL DEFAULT 'USD',
    "notes" TEXT,
    "organizationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StockPosition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyReview" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "summary" TEXT NOT NULL DEFAULT '',
    "action" TEXT NOT NULL DEFAULT 'hold',
    "organizationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Company_organizationId_idx" ON "Company"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "Company_organizationId_ticker_key" ON "Company"("organizationId", "ticker");

-- CreateIndex
CREATE INDEX "CompanyFinancial_companyId_idx" ON "CompanyFinancial"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyFinancial_companyId_year_key" ON "CompanyFinancial"("companyId", "year");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyEnv_companyId_key" ON "CompanyEnv"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanySentiment_companyId_key" ON "CompanySentiment"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyThesis_companyId_key" ON "CompanyThesis"("companyId");

-- CreateIndex
CREATE INDEX "StockPosition_organizationId_idx" ON "StockPosition"("organizationId");

-- CreateIndex
CREATE INDEX "CompanyReview_organizationId_idx" ON "CompanyReview"("organizationId");

-- AddForeignKey
ALTER TABLE "Company" ADD CONSTRAINT "Company_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyFinancial" ADD CONSTRAINT "CompanyFinancial_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyEnv" ADD CONSTRAINT "CompanyEnv_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanySentiment" ADD CONSTRAINT "CompanySentiment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyThesis" ADD CONSTRAINT "CompanyThesis_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockPosition" ADD CONSTRAINT "StockPosition_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockPosition" ADD CONSTRAINT "StockPosition_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockPosition" ADD CONSTRAINT "StockPosition_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyReview" ADD CONSTRAINT "CompanyReview_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "SecurityCounter" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityCounter_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "TOTPUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TOTPUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SecurityCounter_resetAt_idx" ON "SecurityCounter"("resetAt");

-- CreateIndex
CREATE UNIQUE INDEX "TOTPUsage_userId_code_key" ON "TOTPUsage"("userId", "code");

-- CreateIndex
CREATE INDEX "TOTPUsage_usedAt_idx" ON "TOTPUsage"("usedAt");

-- AddForeignKey
ALTER TABLE "TOTPUsage" ADD CONSTRAINT "TOTPUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

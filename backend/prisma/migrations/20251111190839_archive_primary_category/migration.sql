-- CreateEnum
CREATE TYPE "ArchivePrimaryCategory" AS ENUM ('PROJECT', 'CUSTOMER', 'ADMIN', 'HR', 'FINANCE', 'AUDIO_VISUAL', 'PHYSICAL');

-- AlterTable
ALTER TABLE "Archive" ADD COLUMN     "categoryCode" TEXT,
ADD COLUMN     "companyCode" TEXT,
ADD COLUMN     "primaryCategory" "ArchivePrimaryCategory" NOT NULL DEFAULT 'PROJECT',
ADD COLUMN     "projectCode" TEXT,
ADD COLUMN     "sequenceNumber" INTEGER;

-- CreateIndex
CREATE INDEX "Archive_companyCode_projectCode_categoryCode_idx" ON "Archive"("companyCode", "projectCode", "categoryCode");

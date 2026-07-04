-- AlterTable
ALTER TABLE "Archive" ADD COLUMN     "storageBoxId" TEXT;

-- CreateTable
CREATE TABLE "ArchiveRoom" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "manager" TEXT,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArchiveRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageCabinet" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageCabinet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageLayer" (
    "id" TEXT NOT NULL,
    "cabinetId" TEXT NOT NULL,
    "levelNo" INTEGER NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageLayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageBox" (
    "id" TEXT NOT NULL,
    "layerId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT,
    "capacity" INTEGER,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageBox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArchiveRoom_code_key" ON "ArchiveRoom"("code");

-- CreateIndex
CREATE UNIQUE INDEX "StorageCabinet_roomId_code_key" ON "StorageCabinet"("roomId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "StorageLayer_cabinetId_levelNo_key" ON "StorageLayer"("cabinetId", "levelNo");

-- CreateIndex
CREATE UNIQUE INDEX "StorageBox_layerId_code_key" ON "StorageBox"("layerId", "code");

-- CreateIndex
CREATE INDEX "Archive_storageBoxId_idx" ON "Archive"("storageBoxId");

-- AddForeignKey
ALTER TABLE "StorageCabinet" ADD CONSTRAINT "StorageCabinet_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ArchiveRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageLayer" ADD CONSTRAINT "StorageLayer_cabinetId_fkey" FOREIGN KEY ("cabinetId") REFERENCES "StorageCabinet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorageBox" ADD CONSTRAINT "StorageBox_layerId_fkey" FOREIGN KEY ("layerId") REFERENCES "StorageLayer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Archive" ADD CONSTRAINT "Archive_storageBoxId_fkey" FOREIGN KEY ("storageBoxId") REFERENCES "StorageBox"("id") ON DELETE SET NULL ON UPDATE CASCADE;

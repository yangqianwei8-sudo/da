-- AlterTable: add dimension columns with defaults for existing rows
ALTER TABLE "StorageLayer" ADD COLUMN "widthX" DOUBLE PRECISION;
ALTER TABLE "StorageLayer" ADD COLUMN "heightY" DOUBLE PRECISION;
ALTER TABLE "StorageLayer" ADD COLUMN "depthZ" DOUBLE PRECISION;

UPDATE "StorageLayer"
SET "widthX" = 900, "heightY" = 350, "depthZ" = 400
WHERE "widthX" IS NULL;

ALTER TABLE "StorageLayer" ALTER COLUMN "widthX" SET NOT NULL;
ALTER TABLE "StorageLayer" ALTER COLUMN "heightY" SET NOT NULL;
ALTER TABLE "StorageLayer" ALTER COLUMN "depthZ" SET NOT NULL;

ALTER TABLE "StorageBox" ADD COLUMN "widthX" DOUBLE PRECISION;
ALTER TABLE "StorageBox" ADD COLUMN "heightY" DOUBLE PRECISION;
ALTER TABLE "StorageBox" ADD COLUMN "thicknessZ" DOUBLE PRECISION;

UPDATE "StorageBox"
SET "widthX" = 300, "heightY" = 240, "thicknessZ" = 80
WHERE "widthX" IS NULL;

ALTER TABLE "StorageBox" ALTER COLUMN "widthX" SET NOT NULL;
ALTER TABLE "StorageBox" ALTER COLUMN "heightY" SET NOT NULL;
ALTER TABLE "StorageBox" ALTER COLUMN "thicknessZ" SET NOT NULL;

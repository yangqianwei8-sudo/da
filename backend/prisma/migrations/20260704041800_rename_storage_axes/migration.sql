-- Rename axis columns: X=左右, Y=前后, Z=上下
ALTER TABLE "StorageLayer" RENAME COLUMN "depthZ" TO "spanY";
ALTER TABLE "StorageLayer" RENAME COLUMN "heightY" TO "heightZ";

ALTER TABLE "StorageBox" RENAME COLUMN "thicknessZ" TO "spanY";
ALTER TABLE "StorageBox" RENAME COLUMN "heightY" TO "heightZ";

-- AlterTable
ALTER TABLE "drugs" ADD COLUMN     "seq" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "shortname" VARCHAR(50);

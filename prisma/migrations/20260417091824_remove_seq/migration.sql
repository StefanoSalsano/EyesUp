/*
  Warnings:

  - You are about to drop the column `seq` on the `treatment_types` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "treatment_types" DROP COLUMN "seq",
ALTER COLUMN "updated_at" DROP DEFAULT;

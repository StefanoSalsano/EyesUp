/*
  Warnings:

  - Made the column `status` on table `visits` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "visits" ALTER COLUMN "status" SET NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'draft';

/*
  Warnings:

  - The `status` column on the `visits` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "VisitStatus" AS ENUM ('draft', 'closed');

-- AlterTable
ALTER TABLE "visits" DROP COLUMN "status",
ADD COLUMN     "status" "VisitStatus";

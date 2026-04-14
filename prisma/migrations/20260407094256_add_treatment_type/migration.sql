/*
  Warnings:

  - The `type` column on the `treatments` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "TreatmentType" AS ENUM ('IVT', 'Las', 'ALT', 'IYAG', 'CYAG', 'Crio', 'CFC', 'PDT', 'FACO', 'PPV', 'Trab', 'STI', 'AL');

-- AlterTable
ALTER TABLE "treatments" DROP COLUMN "type",
ADD COLUMN     "type" "TreatmentType";

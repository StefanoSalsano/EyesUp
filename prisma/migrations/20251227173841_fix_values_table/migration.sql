/*
  Warnings:

  - A unique constraint covering the columns `[legacy_id]` on the table `value_defs` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `legacy_id` to the `value_defs` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "value_defs" ADD COLUMN     "legacy_id" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "value_defs_legacy_id_key" ON "value_defs"("legacy_id");

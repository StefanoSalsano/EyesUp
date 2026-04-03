/*
  Warnings:

  - You are about to drop the column `is_persistent` on the `item_defs` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "item_defs" DROP COLUMN "is_persistent";

-- AlterTable
ALTER TABLE "value_defs" ADD COLUMN     "is_persistent" BOOLEAN NOT NULL DEFAULT false;

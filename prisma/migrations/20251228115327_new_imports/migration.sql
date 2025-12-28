/*
  Warnings:

  - Added the required column `type` to the `item_defs` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ItemStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EyeScope" AS ENUM ('single', 'double');

-- AlterTable
ALTER TABLE "builds" ADD COLUMN     "template_version_id" INTEGER;

-- AlterTable
ALTER TABLE "item_defs" ADD COLUMN     "description" TEXT,
ADD COLUMN     "eyeScope" "EyeScope" NOT NULL DEFAULT 'single',
ADD COLUMN     "status" "ItemStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "type" VARCHAR(50) NOT NULL;

-- AlterTable
ALTER TABLE "value_defs" ADD COLUMN     "def" VARCHAR(255),
ADD COLUMN     "dictionary_id" INTEGER;

-- AlterTable
ALTER TABLE "visits" ADD COLUMN     "template_version_id" INTEGER;

-- CreateTable
CREATE TABLE "dictionaries" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(255) NOT NULL,
    "label" VARCHAR(255),
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dictionaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "dictionaries_code_key" ON "dictionaries"("code");

-- CreateIndex
CREATE INDEX "builds_template_version_id_idx" ON "builds"("template_version_id");

-- CreateIndex
CREATE INDEX "item_defs_template_version_id_parent_id_seq_idx" ON "item_defs"("template_version_id", "parent_id", "seq");

-- CreateIndex
CREATE INDEX "item_defs_template_version_id_status_idx" ON "item_defs"("template_version_id", "status");

-- CreateIndex
CREATE INDEX "item_defs_template_version_id_type_idx" ON "item_defs"("template_version_id", "type");

-- CreateIndex
CREATE INDEX "value_defs_type_idx" ON "value_defs"("type");

-- CreateIndex
CREATE INDEX "value_defs_dictionary_id_idx" ON "value_defs"("dictionary_id");

-- CreateIndex
CREATE INDEX "visits_template_version_id_idx" ON "visits"("template_version_id");

-- AddForeignKey
ALTER TABLE "builds" ADD CONSTRAINT "builds_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "template_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "template_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "value_defs" ADD CONSTRAINT "value_defs_dictionary_id_fkey" FOREIGN KEY ("dictionary_id") REFERENCES "dictionaries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

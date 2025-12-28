/*
  Warnings:

  - A unique constraint covering the columns `[fiscal_code]` on the table `patients` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "EyeSide" AS ENUM ('none', 'left', 'right');

-- CreateTable
CREATE TABLE "visits" (
    "id" SERIAL NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "date" TIMESTAMPTZ(6) NOT NULL,
    "status" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "template_versions" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "template_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_defs" (
    "id" SERIAL NOT NULL,
    "template_version_id" INTEGER NOT NULL,
    "parent_id" INTEGER,
    "code" VARCHAR(255) NOT NULL,
    "label" VARCHAR(255) NOT NULL,
    "seq" INTEGER NOT NULL,

    CONSTRAINT "item_defs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "value_defs" (
    "id" SERIAL NOT NULL,
    "item_def_id" INTEGER NOT NULL,
    "code" VARCHAR(255) NOT NULL,
    "label" VARCHAR(255) NOT NULL,
    "seq" INTEGER NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "min" DOUBLE PRECISION,
    "max" DOUBLE PRECISION,
    "interval" DOUBLE PRECISION,
    "data_json" JSONB,

    CONSTRAINT "value_defs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_values" (
    "id" BIGSERIAL NOT NULL,
    "visitId" INTEGER NOT NULL,
    "patientId" INTEGER NOT NULL,
    "valueDefId" INTEGER NOT NULL,
    "eye" "EyeSide" NOT NULL DEFAULT 'none',
    "valBool" BOOLEAN,
    "valNum" DOUBLE PRECISION,
    "valText" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_values_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "visits_patient_id_date_idx" ON "visits"("patient_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "template_versions_name_key" ON "template_versions"("name");

-- CreateIndex
CREATE INDEX "item_defs_template_version_id_seq_idx" ON "item_defs"("template_version_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "item_defs_template_version_id_code_key" ON "item_defs"("template_version_id", "code");

-- CreateIndex
CREATE INDEX "value_defs_item_def_id_seq_idx" ON "value_defs"("item_def_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "value_defs_item_def_id_code_key" ON "value_defs"("item_def_id", "code");

-- CreateIndex
CREATE INDEX "clinical_values_visitId_idx" ON "clinical_values"("visitId");

-- CreateIndex
CREATE INDEX "clinical_values_patientId_visitId_idx" ON "clinical_values"("patientId", "visitId");

-- CreateIndex
CREATE INDEX "clinical_values_valueDefId_idx" ON "clinical_values"("valueDefId");

-- CreateIndex
CREATE INDEX "clinical_values_valueDefId_valBool_idx" ON "clinical_values"("valueDefId", "valBool");

-- CreateIndex
CREATE INDEX "clinical_values_valueDefId_valNum_idx" ON "clinical_values"("valueDefId", "valNum");

-- CreateIndex
CREATE UNIQUE INDEX "patients_fiscal_code_key" ON "patients"("fiscal_code");

-- AddForeignKey
ALTER TABLE "visits" ADD CONSTRAINT "visits_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_defs" ADD CONSTRAINT "item_defs_template_version_id_fkey" FOREIGN KEY ("template_version_id") REFERENCES "template_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_defs" ADD CONSTRAINT "item_defs_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "item_defs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "value_defs" ADD CONSTRAINT "value_defs_item_def_id_fkey" FOREIGN KEY ("item_def_id") REFERENCES "item_defs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_values" ADD CONSTRAINT "clinical_values_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "visits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_values" ADD CONSTRAINT "clinical_values_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_values" ADD CONSTRAINT "clinical_values_valueDefId_fkey" FOREIGN KEY ("valueDefId") REFERENCES "value_defs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

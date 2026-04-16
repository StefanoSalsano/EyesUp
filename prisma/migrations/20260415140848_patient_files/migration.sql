-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('PERSONAL_DATA', 'CLINICAL_DATA', 'RESEARCH');

-- CreateTable
CREATE TABLE "patient_consents" (
    "id" SERIAL NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "type" "ConsentType" NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "mimetype" VARCHAR(50),
    "path" VARCHAR(500) NOT NULL,
    "size" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_consents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patient_consents_patient_id_idx" ON "patient_consents"("patient_id");

-- CreateIndex
CREATE UNIQUE INDEX "patient_consents_patient_id_type_key" ON "patient_consents"("patient_id", "type");

-- AddForeignKey
ALTER TABLE "patient_consents" ADD CONSTRAINT "patient_consents_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

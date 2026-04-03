-- CreateTable
CREATE TABLE "treatments" (
    "id" SERIAL NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "drug_id" INTEGER,
    "type" VARCHAR(255),
    "date" TIMESTAMPTZ(6),
    "eye" "EyeSide" NOT NULL DEFAULT 'none',
    "surgeon" VARCHAR(255),
    "expiration_date" TIMESTAMPTZ(6),
    "lot" VARCHAR(255),
    "complications" TEXT,
    "notes" TEXT,
    "untreated" BOOLEAN NOT NULL DEFAULT false,
    "missing" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_files" (
    "id" SERIAL NOT NULL,
    "treatment_id" INTEGER NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "mimetype" VARCHAR(50),
    "path" VARCHAR(500) NOT NULL,
    "size" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "treatments_patient_id_idx" ON "treatments"("patient_id");

-- CreateIndex
CREATE INDEX "treatments_drug_id_idx" ON "treatments"("drug_id");

-- CreateIndex
CREATE INDEX "treatment_files_treatment_id_idx" ON "treatment_files"("treatment_id");

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_drug_id_fkey" FOREIGN KEY ("drug_id") REFERENCES "drugs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_files" ADD CONSTRAINT "treatment_files_treatment_id_fkey" FOREIGN KEY ("treatment_id") REFERENCES "treatments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

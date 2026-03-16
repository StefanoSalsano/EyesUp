-- AlterTable
ALTER TABLE "visit_files" ADD COLUMN     "mimetype" VARCHAR(50);

-- CreateTable
CREATE TABLE "drugs" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "brand" VARCHAR(255),
    "purpose" TEXT,
    "dosage" TEXT,
    "pharmaceutical_form" VARCHAR(255),
    "active_ingredient" TEXT,
    "excipients" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "drugs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "drugs_name_idx" ON "drugs"("name");

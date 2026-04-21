-- AlterTable
ALTER TABLE "treatments" DROP COLUMN "type",
ADD COLUMN     "type_id" INTEGER;

-- DropEnum
DROP TYPE "TreatmentType";

-- CreateTable
CREATE TABLE "treatment_types" (
    "id" SERIAL NOT NULL,
    "seq" INTEGER NOT NULL DEFAULT 0,
    "name" VARCHAR(255) NOT NULL,
    "has_drug" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "treatment_types_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "treatment_types_name_idx" ON "treatment_types"("name");

-- CreateIndex
CREATE INDEX "treatments_type_id_idx" ON "treatments"("type_id");

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "treatment_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;


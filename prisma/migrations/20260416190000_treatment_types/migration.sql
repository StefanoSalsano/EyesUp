-- CreateTable
CREATE TABLE "treatment_types" (
    "id" SERIAL NOT NULL,
    "seq" INTEGER NOT NULL DEFAULT 0,
    "name" VARCHAR(255) NOT NULL,
    "has_drug" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "treatment_types_pkey" PRIMARY KEY ("id")
);

-- Insert Default Data
INSERT INTO "treatment_types" ("name", "has_drug") VALUES 
('IVT', true),
('Las', false),
('ALT', false),
('IYAG', false),
('CYAG', false),
('Crio', false),
('CFC', false),
('PDT', false),
('FACO', false),
('PPV', false),
('Trab', false),
('STI', false),
('AL', false);

-- CreateIndex
CREATE INDEX "treatment_types_name_idx" ON "treatment_types"("name");

-- AlterTable (Add Column)
ALTER TABLE "treatments" ADD COLUMN "type_id" INTEGER;

-- Data Migration (map existing strings to IDs)
UPDATE "treatments" t
SET "type_id" = tt.id
FROM "treatment_types" tt
WHERE t.type::text = tt.name;

-- AlterTable (Drop Column and Enum)
ALTER TABLE "treatments" DROP COLUMN "type";
DROP TYPE "TreatmentType";

-- CreateIndex
CREATE INDEX "treatments_type_id_idx" ON "treatments"("type_id");

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "treatment_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "diagnostic_types" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnostic_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnostic_activities" (
    "id" SERIAL NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "type_id" INTEGER,
    "diagnostic_types_name" VARCHAR(255),
    "date" TIMESTAMPTZ(6),
    "eye" "EyeSide" NOT NULL DEFAULT 'none',
    "operator" VARCHAR(255),
    "report" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnostic_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnostic_activity_files" (
    "id" SERIAL NOT NULL,
    "diagnostic_activity_id" INTEGER NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "mimetype" VARCHAR(50),
    "path" VARCHAR(500) NOT NULL,
    "size" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnostic_activity_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "diagnostic_types_name_idx" ON "diagnostic_types"("name");

-- CreateIndex
CREATE INDEX "diagnostic_activities_patient_id_idx" ON "diagnostic_activities"("patient_id");

-- CreateIndex
CREATE INDEX "diagnostic_activities_type_id_idx" ON "diagnostic_activities"("type_id");

-- CreateIndex
CREATE INDEX "diagnostic_activity_files_diagnostic_activity_id_idx" ON "diagnostic_activity_files"("diagnostic_activity_id");

-- AddForeignKey
ALTER TABLE "diagnostic_activities" ADD CONSTRAINT "diagnostic_activities_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_activities" ADD CONSTRAINT "diagnostic_activities_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "diagnostic_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnostic_activity_files" ADD CONSTRAINT "diagnostic_activity_files_diagnostic_activity_id_fkey" FOREIGN KEY ("diagnostic_activity_id") REFERENCES "diagnostic_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

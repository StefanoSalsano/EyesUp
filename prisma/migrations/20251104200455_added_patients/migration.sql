-- CreateTable
CREATE TABLE "patients" (
    "id" SERIAL NOT NULL,
    "build_id" INTEGER,
    "name" TEXT NOT NULL,
    "surname" TEXT NOT NULL,
    "fiscal_code" TEXT NOT NULL,
    "gender" TEXT NOT NULL,
    "ethnicity" TEXT NOT NULL,
    "birth_date" TIMESTAMPTZ(6) NOT NULL,
    "birth_place" TEXT NOT NULL,
    "formatted_address" TEXT,
    "city" TEXT,
    "postal_code" TEXT,
    "address" TEXT,
    "district" TEXT,
    "email" TEXT,
    "phone_country" TEXT,
    "phone_main" TEXT,
    "info" TEXT,
    "avatar" TEXT,
    "avatar_thumb" TEXT,
    "avatar_thumb_circle" TEXT,
    "lock" INTEGER NOT NULL DEFAULT 0,
    "lock_timestamp" TIMESTAMPTZ(6),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "patients_build_id_idx" ON "patients"("build_id");

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_build_id_fkey" FOREIGN KEY ("build_id") REFERENCES "builds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

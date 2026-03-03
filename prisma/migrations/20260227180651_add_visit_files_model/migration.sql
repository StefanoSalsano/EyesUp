-- CreateTable
CREATE TABLE "visit_files" (
    "id" SERIAL NOT NULL,
    "visit_id" INTEGER NOT NULL,
    "filename" VARCHAR(255) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "path" VARCHAR(500) NOT NULL,
    "size" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "visit_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "visit_files_visit_id_idx" ON "visit_files"("visit_id");

-- AddForeignKey
ALTER TABLE "visit_files" ADD CONSTRAINT "visit_files_visit_id_fkey" FOREIGN KEY ("visit_id") REFERENCES "visits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

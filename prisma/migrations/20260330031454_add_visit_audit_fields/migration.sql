-- AlterTable
ALTER TABLE "visits" ADD COLUMN     "closed_at" TIMESTAMPTZ(6),
ADD COLUMN     "created_by" TEXT,
ADD COLUMN     "updated_by" TEXT;

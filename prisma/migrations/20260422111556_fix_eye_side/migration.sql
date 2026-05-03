/*
  Warnings:

  - The values [none,left,right] on the enum `EyeSide` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "EyeSide_new" AS ENUM ('LEFT', 'RIGHT');
ALTER TABLE "public"."clinical_values" ALTER COLUMN "eye" DROP DEFAULT;
ALTER TABLE "public"."treatments" ALTER COLUMN "eye" DROP DEFAULT;
ALTER TABLE "clinical_values" ALTER COLUMN "eye" TYPE "EyeSide_new" USING ("eye"::text::"EyeSide_new");
ALTER TABLE "treatments" ALTER COLUMN "eye" TYPE "EyeSide_new" USING ("eye"::text::"EyeSide_new");
ALTER TABLE "appointments" ALTER COLUMN "eye" TYPE "EyeSide_new" USING ("eye"::text::"EyeSide_new");
ALTER TYPE "EyeSide" RENAME TO "EyeSide_old";
ALTER TYPE "EyeSide_new" RENAME TO "EyeSide";
DROP TYPE "public"."EyeSide_old";
COMMIT;

-- AlterTable
ALTER TABLE "clinical_values" ALTER COLUMN "eye" DROP DEFAULT;

-- AlterTable
ALTER TABLE "treatments" ALTER COLUMN "eye" DROP DEFAULT;

/*
  Warnings:

  - You are about to drop the `Document` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "public"."Document";

-- CreateTable
CREATE TABLE "builds" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255),
    "chief" VARCHAR(255),
    "structure" VARCHAR(255),
    "address" VARCHAR(255),
    "phone" VARCHAR(255),
    "email" VARCHAR(255),
    "code" VARCHAR(255),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "builds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "buildId" INTEGER,
    "role" VARCHAR(255) NOT NULL DEFAULT 'UNDEFINED',
    "name" VARCHAR(255),
    "surname" VARCHAR(255),
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255),
    "info" TEXT,
    "avatar" VARCHAR(255),
    "emailVerifiedAt" TIMESTAMP(3),
    "confirmationCode" VARCHAR(255),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_buildId_idx" ON "users"("buildId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "builds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

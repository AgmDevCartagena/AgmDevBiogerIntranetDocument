/*
  Warnings:

  - You are about to drop the `ImageProcess` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ImageProcess" DROP CONSTRAINT "ImageProcess_processId_fkey";

-- DropTable
DROP TABLE "ImageProcess";

-- CreateTable
CREATE TABLE "image_process" (
    "id" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileMimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "processId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "image_process_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "image_process_processId_idx" ON "image_process"("processId");

-- AddForeignKey
ALTER TABLE "image_process" ADD CONSTRAINT "image_process_processId_fkey" FOREIGN KEY ("processId") REFERENCES "processes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

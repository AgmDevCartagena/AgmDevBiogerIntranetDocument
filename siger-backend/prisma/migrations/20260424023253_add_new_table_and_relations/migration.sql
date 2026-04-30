-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "typeItemProcessId" TEXT;

-- CreateTable
CREATE TABLE "type_item_process" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "type_item_process_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "documents_typeItemProcessId_idx" ON "documents"("typeItemProcessId");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_typeItemProcessId_fkey" FOREIGN KEY ("typeItemProcessId") REFERENCES "type_item_process"("id") ON DELETE SET NULL ON UPDATE CASCADE;

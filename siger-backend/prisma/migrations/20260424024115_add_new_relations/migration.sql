/*
  Warnings:

  - Added the required column `processItemId` to the `type_item_process` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "type_item_process" ADD COLUMN     "processItemId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "type_item_process_processItemId_idx" ON "type_item_process"("processItemId");

-- AddForeignKey
ALTER TABLE "type_item_process" ADD CONSTRAINT "type_item_process_processItemId_fkey" FOREIGN KEY ("processItemId") REFERENCES "process_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

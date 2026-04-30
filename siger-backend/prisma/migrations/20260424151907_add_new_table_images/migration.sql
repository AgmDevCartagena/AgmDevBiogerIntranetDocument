-- CreateTable
CREATE TABLE "ImageProcess" (
    "id" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileMimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "processId" TEXT NOT NULL,

    CONSTRAINT "ImageProcess_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ImageProcess" ADD CONSTRAINT "ImageProcess_processId_fkey" FOREIGN KEY ("processId") REFERENCES "processes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

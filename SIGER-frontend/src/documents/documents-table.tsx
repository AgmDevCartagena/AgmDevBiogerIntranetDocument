'use client';

import { useMemo } from 'react';
import type { Document as DocumentModel } from '@/models/Document';
import { createColumns } from './columns';
import { DataTable } from './data-table';
import {
  useDocumentPreview,
  DocumentPreviewDialog,
} from '@/components/document-preview';

export default function DocumentsTable({
  data = [],
}: {
  data?: DocumentModel[];
}) {
  const { previewDoc, openPreview, closePreview } = useDocumentPreview();

  const cols = useMemo(() => createColumns(openPreview), [openPreview]);

  return (
    <div className="container mx-auto">
      <DataTable columns={cols} data={data} />
      <DocumentPreviewDialog doc={previewDoc} onClose={closePreview} />
    </div>
  );
}

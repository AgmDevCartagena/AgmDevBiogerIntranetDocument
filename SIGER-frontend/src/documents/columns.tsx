import type { ColumnDef } from '@tanstack/react-table';
import type { Document } from '../models/Document';
import { Button } from '@/components/ui/button';
import { DownloadIcon, EyeIcon } from 'lucide-react';
import { apiUrl } from '@/lib/api';

export type OnPreviewFn = (doc: Document) => void;

export function createColumns(onPreview: OnPreviewFn): ColumnDef<Document>[] {
  return [
    {
      accessorKey: 'code',
      header: 'Código',
    },
    {
      accessorKey: 'name',
      header: 'Nombre',
    },
    {
      id: 'process',
      header: 'Proceso',
      cell: ({ row }) => row.original.process?.name ?? '—',
    },
    {
      accessorKey: 'publishedAt',
      header: 'Fecha de Publicación',
      cell: ({ row }) => {
        const date = new Date(row.original.publishedAt);
        return date.toLocaleDateString('es-CO');
      },
    },
    {
      accessorKey: 'version',
      header: 'Versión',
    },
    {
      id: 'actions',
      header: 'Acciones',
      cell: ({ row }) => {
        const doc = row.original;
        const downloadUrl = apiUrl(
          `/documents/${doc.id}/download?disposition=attachment`,
        );

        return (
          <div className="flex gap-3 items-center">
            <Button variant="outline" size="sm" onClick={() => onPreview(doc)}>
              <span className="flex items-center gap-1.5">
                <EyeIcon size={16} />
                Visualizar
              </span>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href={downloadUrl} download>
                <span className="flex items-center gap-1.5">
                  <DownloadIcon size={16} />
                  Descargar
                </span>
              </a>
            </Button>
          </div>
        );
      },
    },
  ];
}

// Keep a static export for backwards compatibility (no preview)
export const columns: ColumnDef<Document>[] = createColumns(() => {});

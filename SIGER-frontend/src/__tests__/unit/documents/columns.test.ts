import { describe, it, expect, vi } from 'vitest';
import type { Document } from '@/models/Document';
import { createColumns } from '@/documents/columns';

const mockDoc: Document = {
  id: 'doc-1',
  code: 'DOC-001',
  name: 'Manual de Calidad',
  version: '1.0',
  publishedAt: '2025-06-15T00:00:00.000Z',
  fileName: 'manual.pdf',
  fileMimeType: 'application/pdf',
  fileSizeBytes: 5000,
  process: { name: 'Gestión Comercial', slug: 'gestion-comercial' },
};

describe('createColumns', () => {
  it('should create 6 columns', () => {
    const cols = createColumns(() => {});
    expect(cols).toHaveLength(6);
  });

  it('should have correct column keys', () => {
    const cols = createColumns(() => {});
    const ids = cols.map((c) => ('accessorKey' in c ? c.accessorKey : c.id));
    expect(ids).toEqual([
      'code',
      'name',
      'process',
      'publishedAt',
      'version',
      'actions',
    ]);
  });

  it('should have correct headers', () => {
    const cols = createColumns(() => {});
    const headers = cols.map((c) => c.header);
    expect(headers).toEqual([
      'Código',
      'Nombre',
      'Proceso',
      'Fecha de Publicación',
      'Versión',
      'Acciones',
    ]);
  });
});

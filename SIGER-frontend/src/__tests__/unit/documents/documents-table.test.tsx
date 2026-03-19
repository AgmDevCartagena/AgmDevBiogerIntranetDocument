import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import DocumentsTable from '@/documents/documents-table';
import type { Document } from '@/models/Document';

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <div>{children}</div>,
}));

const docs: Document[] = [
  {
    id: '1',
    code: 'DOC-001',
    name: 'Manual de Calidad',
    version: '1.0',
    publishedAt: '2025-01-15T00:00:00.000Z',
    fileName: 'manual.pdf',
    fileMimeType: 'application/pdf',
    fileSizeBytes: 5000,
    process: { name: 'Gestión Comercial', slug: 'gestion-comercial' },
  },
];

describe('DocumentsTable', () => {
  it('renders with empty data by default', () => {
    render(<DocumentsTable />);
    expect(screen.getByText('No results.')).toBeInTheDocument();
  });

  it('renders documents when provided', () => {
    render(<DocumentsTable data={docs} />);
    expect(screen.getByText('DOC-001')).toBeInTheDocument();
    expect(screen.getByText('Manual de Calidad')).toBeInTheDocument();
    expect(screen.getByText('Gestión Comercial')).toBeInTheDocument();
  });

  it('renders action buttons for each document', () => {
    render(<DocumentsTable data={docs} />);
    expect(screen.getByText('Visualizar')).toBeInTheDocument();
    expect(screen.getByText('Descargar')).toBeInTheDocument();
  });
});

import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../test-utils';
import DocumentsPage from '@/documents/documents-page';
import '../setup';

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <div>{children}</div>,
}));

describe('DocumentsPage integration', () => {
  it('fetches and displays documents from API', async () => {
    renderWithProviders(<DocumentsPage />);

    await waitFor(() => {
      expect(screen.getByText('Manual de Calidad')).toBeInTheDocument();
    });

    expect(screen.getByText('DOC-001')).toBeInTheDocument();
    expect(screen.getByText('Procedimiento Operativo')).toBeInTheDocument();
    expect(screen.getByText('DOC-002')).toBeInTheDocument();
  });

  it('renders search input', async () => {
    renderWithProviders(<DocumentsPage />);

    expect(
      screen.getByPlaceholderText(
        'Buscar por nombre de proceso, código o nombre de documento...',
      ),
    ).toBeInTheDocument();
  });

  it('shows documents table title', async () => {
    renderWithProviders(<DocumentsPage />);

    expect(screen.getByText('Documentos')).toBeInTheDocument();
  });
});

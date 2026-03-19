import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../test-utils';
import AdminProcessesPage from '@/processes/index';
import userEvent from '@testing-library/user-event';
import '../setup';

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <div>{children}</div>,
}));

describe('AdminProcessesPage integration', () => {
  it('fetches and displays processes list', async () => {
    renderWithProviders(<AdminProcessesPage />);

    await waitFor(() => {
      expect(screen.getByText('Gestión Comercial')).toBeInTheDocument();
    });

    expect(screen.getByText('Gestión Integral')).toBeInTheDocument();
  });

  it('shows "Gestión de Procesos" title', async () => {
    renderWithProviders(<AdminProcessesPage />);

    await waitFor(() => {
      expect(screen.getByText('Gestión de Procesos')).toBeInTheDocument();
    });
  });

  it('navigates to process detail and shows documents', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminProcessesPage />);

    await waitFor(() => {
      expect(screen.getByText('Gestión Comercial')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Gestión Comercial'));

    await waitFor(() => {
      expect(screen.getByText('DOC-001')).toBeInTheDocument();
    });

    expect(screen.getByText('Manual de Calidad')).toBeInTheDocument();
  });
});

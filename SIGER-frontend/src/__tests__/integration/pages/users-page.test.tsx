import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../test-utils';
import UsersPage from '@/admin/users/users-page';
import userEvent from '@testing-library/user-event';
import { mockUsers } from '../msw-handlers';
import '../setup';

describe('UsersPage integration', () => {
  const admin = {
    id: 'u1',
    name: 'Admin',
    email: 'admin@test.com',
    role: 'ADMIN' as const,
  };

  it('fetches and displays users from API', async () => {
    renderWithProviders(<UsersPage />, { user: admin });

    await waitFor(() => {
      expect(screen.getByText('Admin')).toBeInTheDocument();
    });

    expect(screen.getByText('admin@test.com')).toBeInTheDocument();
    expect(screen.getByText('editor@test.com')).toBeInTheDocument();
  });

  it('opens create user dialog', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />, { user: admin });

    await waitFor(() => {
      expect(screen.getByText('Admin')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Nuevo usuario'));

    await waitFor(() => {
      expect(
        screen.getByText('Nuevo usuario', {
          selector: 'h2, [role="heading"]',
        }) ||
          screen.getByText('Complete los campos para crear un nuevo usuario.'),
      ).toBeInTheDocument();
    });
  });

  it('displays user roles as badges', async () => {
    renderWithProviders(<UsersPage />, { user: admin });

    await waitFor(() => {
      expect(screen.getByText('Administrador')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Editor').length).toBeGreaterThanOrEqual(1);
  });
});

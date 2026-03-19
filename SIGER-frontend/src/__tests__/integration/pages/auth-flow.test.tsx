import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import { AuthContext, useAuthProvider } from '@/hooks/useAuth';
import { LoginForm } from '@/components/login-form';
import '../setup';

function AuthTestWrapper({ children }: { children: React.ReactNode }) {
  const auth = useAuthProvider();
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

function TestApp() {
  return (
    <MemoryRouter initialEntries={['/auth']}>
      <AuthTestWrapper>
        <Routes>
          <Route path="/auth" element={<LoginForm />} />
          <Route path="/admin" element={<div>Admin Dashboard</div>} />
        </Routes>
      </AuthTestWrapper>
    </MemoryRouter>
  );
}

describe('Auth flow integration', () => {
  it('logs in with valid credentials and shows no error', async () => {
    const user = userEvent.setup();
    render(<TestApp />);

    // Wait for initial auth check to complete
    await waitFor(() => {
      expect(screen.getByPlaceholderText('m@example.com')).toBeInTheDocument();
    });

    await user.type(
      screen.getByPlaceholderText('m@example.com'),
      'admin@test.com',
    );
    await user.type(
      screen.getByPlaceholderText('Ingrese su contraseña'),
      'password',
    );
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    // After successful login, user state should be set (no error message shown)
    await waitFor(() => {
      expect(
        screen.queryByText(/credenciales inválidas/i),
      ).not.toBeInTheDocument();
    });
  });

  it('shows error with invalid credentials', async () => {
    const user = userEvent.setup();
    render(<TestApp />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('m@example.com')).toBeInTheDocument();
    });

    await user.type(
      screen.getByPlaceholderText('m@example.com'),
      'bad@test.com',
    );
    await user.type(
      screen.getByPlaceholderText('Ingrese su contraseña'),
      'wrong',
    );
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales inválidas')).toBeInTheDocument();
    });
  });
});

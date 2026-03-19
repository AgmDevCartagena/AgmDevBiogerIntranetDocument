import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { LoginForm } from '@/components/login-form';
import { AuthContext } from '@/hooks/useAuth';

const mockLogin = vi.fn();
const mockLogout = vi.fn();

function renderLoginForm() {
  return render(
    <AuthContext.Provider
      value={{
        user: null,
        loading: false,
        login: mockLogin,
        logout: mockLogout,
      }}
    >
      <MemoryRouter>
        <LoginForm />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('LoginForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render email and password fields', () => {
    renderLoginForm();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /iniciar sesión/i }),
    ).toBeInTheDocument();
  });

  it('should call login with email and password on submit', async () => {
    mockLogin.mockResolvedValue(undefined);
    renderLoginForm();

    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText(/correo electrónico/i),
      'admin@test.com',
    );
    await user.type(screen.getByLabelText(/contraseña/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(mockLogin).toHaveBeenCalledWith('admin@test.com', 'Password123');
  });

  it('should show error message on login failure', async () => {
    mockLogin.mockRejectedValue(new Error('Credenciales inválidas'));
    renderLoginForm();

    const user = userEvent.setup();
    await user.type(
      screen.getByLabelText(/correo electrónico/i),
      'bad@test.com',
    );
    await user.type(screen.getByLabelText(/contraseña/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales inválidas')).toBeInTheDocument();
    });
  });

  it('should disable button while submitting', async () => {
    // Never resolve to keep submitting state
    mockLogin.mockReturnValue(new Promise(() => {}));
    renderLoginForm();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/correo electrónico/i), 'a@b.com');
    await user.type(screen.getByLabelText(/contraseña/i), '12345678');
    await user.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /ingresando/i }),
      ).toBeDisabled();
    });
  });
});

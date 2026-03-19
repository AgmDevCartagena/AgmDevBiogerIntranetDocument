import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { RequireAuth, RequireRole } from '@/components/require-role';
import { AuthContext } from '@/hooks/useAuth';
import type { ReactNode } from 'react';

const noop = async () => {};

function withAuth(
  user: {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'EDITOR';
  } | null,
  loading: boolean,
  children: ReactNode,
) {
  return (
    <AuthContext.Provider value={{ user, loading, login: noop, logout: noop }}>
      <MemoryRouter>{children}</MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('RequireAuth', () => {
  it('should render children when user has required role', () => {
    const user = {
      id: '1',
      name: 'A',
      email: 'a@b.com',
      role: 'ADMIN' as const,
    };
    render(
      withAuth(
        user,
        false,
        <RequireAuth roles={['ADMIN']}>
          <div>Admin Content</div>
        </RequireAuth>,
      ),
    );
    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });

  it('should render null while loading', () => {
    const { container } = render(
      withAuth(
        null,
        true,
        <RequireAuth roles={['ADMIN']}>
          <div>Content</div>
        </RequireAuth>,
      ),
    );
    expect(container.innerHTML).toBe('');
  });

  it('should redirect to /auth when no user', () => {
    render(
      withAuth(
        null,
        false,
        <RequireAuth roles={['ADMIN']}>
          <div>Content</div>
        </RequireAuth>,
      ),
    );
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('should redirect when user role not in allowed list', () => {
    const user = {
      id: '1',
      name: 'E',
      email: 'e@b.com',
      role: 'EDITOR' as const,
    };
    render(
      withAuth(
        user,
        false,
        <RequireAuth roles={['ADMIN']}>
          <div>Admin Only</div>
        </RequireAuth>,
      ),
    );
    expect(screen.queryByText('Admin Only')).not.toBeInTheDocument();
  });
});

describe('RequireRole', () => {
  it('should delegate to RequireAuth with single role', () => {
    const user = {
      id: '1',
      name: 'A',
      email: 'a@b.com',
      role: 'ADMIN' as const,
    };
    render(
      withAuth(
        user,
        false,
        <RequireRole role="ADMIN">
          <div>Admin</div>
        </RequireRole>,
      ),
    );
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });
});

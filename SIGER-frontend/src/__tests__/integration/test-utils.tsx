import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthContext, type AuthUser } from '@/hooks/useAuth';
import { BreadcrumbProvider } from '@/context/BreadcrumbContext';

type WrapperOptions = {
  user?: AuthUser | null;
  loading?: boolean;
  route?: string;
};

export function renderWithProviders(
  ui: React.ReactElement,
  options: WrapperOptions = {},
) {
  const { user = null, loading = false, route = '/' } = options;

  const authValue = {
    user,
    loading,
    login: async () => {},
    logout: async () => {},
  };

  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthContext.Provider value={authValue}>
        <BreadcrumbProvider>{ui}</BreadcrumbProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

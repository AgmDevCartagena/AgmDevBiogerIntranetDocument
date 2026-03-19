import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useAuthProvider } from '@/hooks/useAuth';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  apiUrl: (path: string) => `http://localhost:3000/api/v1${path}`,
}));

import { apiFetch } from '@/lib/api';
const mockApiFetch = vi.mocked(apiFetch);

const mockUser = {
  id: 'u1',
  name: 'Admin',
  email: 'admin@test.com',
  role: 'ADMIN' as const,
};

describe('useAuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should start with loading=true and fetch /auth/me', async () => {
    mockApiFetch.mockResolvedValueOnce(mockUser);

    const { result } = renderHook(() => useAuthProvider());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toEqual(mockUser);
  });

  it('should set user to null when /auth/me fails', async () => {
    mockApiFetch.mockRejectedValueOnce(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuthProvider());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
  });

  it('login should call /auth/login and set user', async () => {
    mockApiFetch.mockRejectedValueOnce(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuthProvider());
    await waitFor(() => expect(result.current.loading).toBe(false));

    mockApiFetch.mockResolvedValueOnce({ user: mockUser });

    await act(async () => {
      await result.current.login('admin@test.com', 'password');
    });

    expect(result.current.user).toEqual(mockUser);
    expect(mockApiFetch).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@test.com', password: 'password' }),
    });
  });

  it('logout should call /auth/logout and clear user', async () => {
    mockApiFetch.mockResolvedValueOnce(mockUser);

    const { result } = renderHook(() => useAuthProvider());
    await waitFor(() => expect(result.current.user).toEqual(mockUser));

    mockApiFetch.mockResolvedValueOnce({ message: 'ok' });

    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.user).toBeNull();
  });

  it('login should throw on failure', async () => {
    mockApiFetch.mockRejectedValueOnce(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuthProvider());
    await waitFor(() => expect(result.current.loading).toBe(false));

    mockApiFetch.mockRejectedValueOnce(new Error('Credenciales inválidas'));

    await expect(
      act(() => result.current.login('bad@test.com', 'wrong')),
    ).rejects.toThrow('Credenciales inválidas');
  });
});

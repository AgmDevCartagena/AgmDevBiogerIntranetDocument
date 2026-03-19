import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiUrl, apiFetch } from '@/lib/api';

// Stub import.meta.env
vi.stubEnv('VITE_API_URL', 'http://localhost:3000/api/v1');

describe('apiUrl', () => {
  it('should concatenate base URL with path', () => {
    expect(apiUrl('/auth/login')).toBe(
      'http://localhost:3000/api/v1/auth/login',
    );
  });

  it('should handle root path', () => {
    expect(apiUrl('')).toBe('http://localhost:3000/api/v1');
  });
});

describe('apiFetch', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should make a GET request with credentials', async () => {
    const mockData = { id: '1', name: 'Test' };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    } as Response);

    const result = await apiFetch('/processes');

    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:3000/api/v1/processes',
      expect.objectContaining({
        credentials: 'include',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }),
    );
    expect(result).toEqual(mockData);
  });

  it('should return data field when present', async () => {
    const mockData = { data: [{ id: '1' }] };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockData),
    } as Response);

    const result = await apiFetch('/users');
    expect(result).toEqual([{ id: '1' }]);
  });

  it('should send JSON body for POST requests', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ user: { id: '1' } }),
    } as Response);

    await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'a@b.com', password: '12345678' }),
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ email: 'a@b.com', password: '12345678' }),
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }),
    );
  });

  it('should NOT set Content-Type for FormData', async () => {
    const formData = new FormData();
    formData.append('name', 'test');

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({}),
    } as Response);

    await apiFetch('/documents', { method: 'POST', body: formData });

    const callHeaders = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][1]
      .headers;
    expect(callHeaders['Content-Type']).toBeUndefined();
  });

  it('should throw error with message from response body', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ message: 'Credenciales inválidas' }),
    } as unknown as Response);

    await expect(apiFetch('/auth/login')).rejects.toThrow(
      'Credenciales inválidas',
    );
  });

  it('should throw generic error when body has no message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(),
    } as unknown as Response);

    await expect(apiFetch('/whatever')).rejects.toThrow('Error 500');
  });
});

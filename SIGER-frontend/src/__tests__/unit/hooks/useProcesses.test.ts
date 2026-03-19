import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useProcesses, useProcess } from '@/hooks/useProcesses';

vi.stubEnv('VITE_API_URL', 'http://localhost:3000/api/v1');

const mockProcesses = [
  {
    id: '1',
    slug: 'gestion-comercial',
    name: 'Gestión Comercial',
    description: null,
    documents: [],
  },
  {
    id: '2',
    slug: 'gestion-de-operaciones',
    name: 'Gestión de Operaciones',
    description: null,
    documents: [],
  },
];

describe('useProcesses', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should fetch and return processes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockProcesses),
    } as Response);

    const { result } = renderHook(() => useProcesses());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.processes).toEqual(mockProcesses);
    expect(result.current.error).toBeNull();
  });

  it('should handle fetch error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ message: 'Server error' }),
    } as unknown as Response);

    const { result } = renderHook(() => useProcesses());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Server error');
    expect(result.current.processes).toEqual([]);
  });
});

describe('useProcess', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('should fetch a single process by slug', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockProcesses[0]),
    } as Response);

    const { result } = renderHook(() => useProcess('gestion-comercial'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.process).toEqual(mockProcesses[0]);
    expect(result.current.error).toBeNull();
  });

  it('should handle error for non-existent slug', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
      json: () => Promise.resolve({ message: 'Not found' }),
    } as unknown as Response);

    const { result } = renderHook(() => useProcess('bad-slug'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Not found');
  });

  it('should not fetch when slug is undefined', () => {
    vi.spyOn(globalThis, 'fetch');
    renderHook(() => useProcess(undefined));
    expect(fetch).not.toHaveBeenCalled();
  });
});

import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useBreadcrumbs } from '@/hooks/useBreadcrumbs';

describe('useBreadcrumbs', () => {
  it('should always include GAN DYNAMIC as first item', () => {
    const { result } = renderHook(() => useBreadcrumbs([]));
    expect(result.current).toEqual([{ label: 'GAN DYNAMIC', path: '/' }]);
  });

  it('should append provided items', () => {
    const { result } = renderHook(() =>
      useBreadcrumbs([
        ['Procesos', '/processes'],
        ['Gestión Comercial', '/processes/gestion-comercial'],
      ]),
    );

    expect(result.current).toEqual([
      { label: 'GAN DYNAMIC', path: '/' },
      { label: 'Procesos', path: '/processes' },
      { label: 'Gestión Comercial', path: '/processes/gestion-comercial' },
    ]);
  });

  it('should memoize result for same input', () => {
    const input: Array<[string, string]> = [['Test', '/test']];
    const { result, rerender } = renderHook(() => useBreadcrumbs(input));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

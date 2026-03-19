import { describe, it, expect } from 'vitest';
import { cn } from '@/lib/utils';

describe('cn', () => {
  it('should merge class names', () => {
    expect(cn('px-2', 'py-3')).toBe('px-2 py-3');
  });

  it('should handle conditional classes', () => {
    expect(cn('base', false && 'hidden', 'extra')).toBe('base extra');
  });

  it('should merge tailwind conflicts (last wins)', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
  });

  it('should handle undefined/null inputs', () => {
    expect(cn('a', undefined, null, 'b')).toBe('a b');
  });

  it('should handle empty call', () => {
    expect(cn()).toBe('');
  });
});

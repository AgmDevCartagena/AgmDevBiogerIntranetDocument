import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDocumentPreview } from '@/components/document-preview';
import type { PreviewDoc } from '@/components/document-preview';

describe('useDocumentPreview', () => {
  const doc: PreviewDoc = {
    id: '1',
    name: 'Manual',
    fileName: 'manual.pdf',
    fileMimeType: 'application/pdf',
  };

  it('starts with null previewDoc', () => {
    const { result } = renderHook(() => useDocumentPreview());
    expect(result.current.previewDoc).toBeNull();
  });

  it('openPreview sets the doc', () => {
    const { result } = renderHook(() => useDocumentPreview());
    act(() => result.current.openPreview(doc));
    expect(result.current.previewDoc).toEqual(doc);
  });

  it('closePreview clears the doc', () => {
    const { result } = renderHook(() => useDocumentPreview());
    act(() => result.current.openPreview(doc));
    act(() => result.current.closePreview());
    expect(result.current.previewDoc).toBeNull();
  });
});

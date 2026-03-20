import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProcessDocumentSearch } from '@/components/global-search';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
  apiUrl: (path: string) => `http://localhost:3000${path}`,
}));

import { apiFetch } from '@/lib/api';
const mockApiFetch = vi.mocked(apiFetch);

const PROCESS_ID = 'proc-123';

describe('ProcessDocumentSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders search input with placeholder', () => {
    render(<ProcessDocumentSearch processId={PROCESS_ID} />);
    expect(
      screen.getByPlaceholderText('Buscar en este proceso...'),
    ).toBeInTheDocument();
  });

  it('does not call API for empty query', async () => {
    render(<ProcessDocumentSearch processId={PROCESS_ID} />);
    const input = screen.getByPlaceholderText('Buscar en este proceso...');
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .type(input, '   ');
    vi.advanceTimersByTime(1000);
    expect(mockApiFetch).not.toHaveBeenCalled();
  });

  it('calls API with processId after debounce and shows results', async () => {
    const results = [
      {
        id: '1',
        code: 'DOC-001',
        name: 'Manual',
        version: '1.0',
        publishedAt: '2025-01-01',
        fileName: 'a.pdf',
        fileMimeType: 'application/pdf',
        fileSizeBytes: 100,
        process: { name: 'Gestión', slug: 'gestion' },
      },
    ];
    mockApiFetch.mockResolvedValueOnce(results);

    render(<ProcessDocumentSearch processId={PROCESS_ID} />);
    const input = screen.getByPlaceholderText('Buscar en este proceso...');

    fireEvent.change(input, { target: { value: 'Manual' } });
    vi.advanceTimersByTime(500);

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        expect.stringContaining('processId=proc-123'),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Manual')).toBeInTheDocument();
    });
  });

  it('opens document in new tab on result selection', async () => {
    const results = [
      {
        id: '1',
        code: 'DOC-001',
        name: 'Manual',
        version: '1.0',
        publishedAt: '2025-01-01',
        fileName: 'a.pdf',
        fileMimeType: 'application/pdf',
        fileSizeBytes: 100,
        process: { name: 'Gestión', slug: 'gestion' },
      },
    ];
    mockApiFetch.mockResolvedValueOnce(results);
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<ProcessDocumentSearch processId={PROCESS_ID} />);
    const input = screen.getByPlaceholderText('Buscar en este proceso...');
    fireEvent.change(input, { target: { value: 'Manual' } });
    vi.advanceTimersByTime(500);

    await waitFor(() => {
      expect(screen.getByText('Manual')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Manual'));
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('/documents/1/download'),
      '_blank',
      'noopener',
    );
    openSpy.mockRestore();
  });
});

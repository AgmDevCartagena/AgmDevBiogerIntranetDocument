import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GlobalSearch } from '@/components/global-search';

const mockNavigate = vi.fn();
vi.mock('react-router', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn(),
}));

import { apiFetch } from '@/lib/api';
const mockApiFetch = vi.mocked(apiFetch);

describe('GlobalSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders search input with placeholder', () => {
    render(<GlobalSearch />);
    expect(
      screen.getByPlaceholderText('Buscar documentos...'),
    ).toBeInTheDocument();
  });

  it('does not call API for empty query', async () => {
    render(<GlobalSearch />);
    const input = screen.getByPlaceholderText('Buscar documentos...');
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .type(input, '   ');
    vi.advanceTimersByTime(3000);
    expect(mockApiFetch).not.toHaveBeenCalled();
  });

  it('calls API after debounce and shows results', async () => {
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

    render(<GlobalSearch />);
    const input = screen.getByPlaceholderText('Buscar documentos...');

    fireEvent.change(input, { target: { value: 'Manual' } });
    vi.advanceTimersByTime(2100);

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        expect.stringContaining('/documents/search'),
      );
    });

    await waitFor(() => {
      expect(screen.getByText('Manual')).toBeInTheDocument();
    });
  });

  it('navigates on result selection', async () => {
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

    render(<GlobalSearch />);
    const input = screen.getByPlaceholderText('Buscar documentos...');
    fireEvent.change(input, { target: { value: 'Manual' } });
    vi.advanceTimersByTime(2100);

    await waitFor(() => {
      expect(screen.getByText('Manual')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Manual'));
    expect(mockNavigate).toHaveBeenCalledWith('/processes/gestion');
  });
});

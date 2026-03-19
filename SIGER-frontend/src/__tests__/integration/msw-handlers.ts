import { http, HttpResponse } from 'msw';

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

export const mockUser = {
  id: 'u1',
  name: 'Admin',
  email: 'admin@test.com',
  role: 'ADMIN' as const,
};

export const mockUsers = [
  mockUser,
  {
    id: 'u2',
    name: 'Editor',
    email: 'editor@test.com',
    role: 'EDITOR' as const,
  },
];

export const mockProcesses = [
  { name: 'Gestión Comercial', slug: 'gestion-comercial' },
  { name: 'Gestión Integral', slug: 'gestion-integral' },
];

export const mockDocuments = [
  {
    id: 'd1',
    code: 'DOC-001',
    name: 'Manual de Calidad',
    version: '1.0',
    publishedAt: '2025-01-15T00:00:00.000Z',
    fileName: 'manual.pdf',
    fileMimeType: 'application/pdf',
    fileSizeBytes: 5000,
    process: { name: 'Gestión Comercial', slug: 'gestion-comercial' },
  },
  {
    id: 'd2',
    code: 'DOC-002',
    name: 'Procedimiento Operativo',
    version: '2.0',
    publishedAt: '2025-02-20T00:00:00.000Z',
    fileName: 'procedimiento.docx',
    fileMimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSizeBytes: 8000,
    process: { name: 'Gestión Integral', slug: 'gestion-integral' },
  },
];

export const handlers = [
  // Auth endpoints
  http.get(`${API}/auth/me`, () => {
    return HttpResponse.json(mockUser);
  }),

  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === 'admin@test.com' && body.password === 'password') {
      return HttpResponse.json({ user: mockUser });
    }
    return HttpResponse.json(
      { message: 'Credenciales inválidas' },
      { status: 401 },
    );
  }),

  http.post(`${API}/auth/logout`, () => {
    return HttpResponse.json({ message: 'ok' });
  }),

  // Users
  http.get(`${API}/users`, () => {
    return HttpResponse.json(mockUsers);
  }),

  http.post(`${API}/users`, () => {
    return HttpResponse.json({
      id: 'u3',
      name: 'New',
      email: 'new@test.com',
      role: 'EDITOR',
    });
  }),

  http.patch(`${API}/users/:id`, () => {
    return HttpResponse.json({ ...mockUser, name: 'Updated' });
  }),

  // Processes
  http.get(`${API}/processes`, () => {
    return HttpResponse.json(mockProcesses);
  }),

  http.get(`${API}/processes/:slug`, ({ params }) => {
    const slug = params.slug as string;
    const process = mockProcesses.find((p) => p.slug === slug);
    if (!process)
      return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    return HttpResponse.json({
      id: 'p1',
      ...process,
      description: null,
      documents: mockDocuments.filter((d) => d.process.slug === slug),
    });
  }),

  http.get(`${API}/processes/:slug/documents`, ({ params }) => {
    const slug = params.slug as string;
    return HttpResponse.json(
      mockDocuments.filter((d) => d.process.slug === slug),
    );
  }),

  // Documents
  http.get(`${API}/documents/search`, ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    if (!q) return HttpResponse.json(mockDocuments);
    return HttpResponse.json(
      mockDocuments.filter(
        (d) =>
          d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q),
      ),
    );
  }),
];

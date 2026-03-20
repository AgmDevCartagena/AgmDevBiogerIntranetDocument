import { type Page } from '@playwright/test';

const API = 'http://localhost:3000/api/v1';

const mockUser = {
  id: 'u1',
  name: 'Admin',
  email: 'admin@test.com',
  role: 'ADMIN',
};

const mockUsers = [
  mockUser,
  { id: 'u2', name: 'Editor User', email: 'editor@test.com', role: 'EDITOR' },
];

const mockProcesses = [
  {
    name: 'Gestión Comercial',
    slug: 'gestion-comercial',
    objective: null,
    characterization: null,
  },
  {
    name: 'Gestión Integral',
    slug: 'gestion-integral',
    objective: null,
    characterization: null,
  },
];

const mockDocuments = [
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

/**
 * Setup API mocks for an authenticated admin user session.
 */
export async function mockApiAsAdmin(page: Page) {
  await page.route(`${API}/auth/me`, (route) =>
    route.fulfill({ json: mockUser }),
  );

  await page.route(`${API}/auth/login`, async (route) => {
    const body = route.request().postDataJSON();
    if (body?.email === 'admin@test.com' && body?.password === 'password') {
      return route.fulfill({ json: { user: mockUser } });
    }
    return route.fulfill({
      status: 401,
      json: { message: 'Credenciales inválidas' },
    });
  });

  await page.route(`${API}/auth/logout`, (route) =>
    route.fulfill({ json: { message: 'ok' } }),
  );

  await page.route(`${API}/users`, (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: mockUsers });
    }
    return route.fulfill({
      json: { id: 'u3', name: 'New', email: 'new@test.com', role: 'EDITOR' },
    });
  });

  await page.route(`${API}/users/*`, (route) =>
    route.fulfill({ json: { ...mockUser, name: 'Updated' } }),
  );

  await page.route(`${API}/processes`, (route) =>
    route.fulfill({ json: mockProcesses }),
  );

  await page.route(`${API}/processes/*/documents`, (route) => {
    const url = route.request().url();
    const slug = url.split('/processes/')[1]?.split('/documents')[0];
    return route.fulfill({
      json: mockDocuments.filter((d) => d.process.slug === slug),
    });
  });

  await page.route(`${API}/processes/*`, (route) => {
    const url = route.request().url();
    // Skip if it's a sub-resource like /documents
    if (url.includes('/documents')) return route.fallback();
    const slug = url.split('/processes/')[1]?.split('?')[0];
    const process = mockProcesses.find((p) => p.slug === slug);
    if (!process)
      return route.fulfill({
        status: 404,
        json: { message: 'Not found' },
      });
    return route.fulfill({
      json: {
        id: 'p1',
        ...process,
        objective: null,
        characterization: null,
        documents: mockDocuments.filter((d) => d.process.slug === slug),
      },
    });
  });

  await page.route(`${API}/documents/search*`, (route) => {
    const url = new URL(route.request().url());
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    if (!q) return route.fulfill({ json: mockDocuments });
    return route.fulfill({
      json: mockDocuments.filter(
        (d) =>
          d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q),
      ),
    });
  });
}

/**
 * Setup API mocks for an unauthenticated session.
 */
export async function mockApiAsGuest(page: Page) {
  await page.route(`${API}/auth/me`, (route) =>
    route.fulfill({ status: 401, json: { message: 'Unauthorized' } }),
  );

  await page.route(`${API}/auth/login`, async (route) => {
    const body = route.request().postDataJSON();
    if (body?.email === 'admin@test.com' && body?.password === 'password') {
      return route.fulfill({ json: { user: mockUser } });
    }
    return route.fulfill({
      status: 401,
      json: { message: 'Credenciales inválidas' },
    });
  });

  await page.route(`${API}/processes`, (route) =>
    route.fulfill({ json: mockProcesses }),
  );

  await page.route(`${API}/documents/search*`, (route) =>
    route.fulfill({ json: mockDocuments }),
  );
}

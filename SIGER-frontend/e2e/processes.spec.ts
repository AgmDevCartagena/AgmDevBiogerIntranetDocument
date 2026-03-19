import { test, expect } from '@playwright/test';
import { mockApiAsAdmin } from './fixtures';

test.describe('Admin processes page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiAsAdmin(page);
  });

  test('displays list of processes', async ({ page }) => {
    await page.goto('/admin/processes');

    await expect(
      page.getByText('Gestión de Procesos', { exact: true }),
    ).toBeVisible();
    await expect(page.getByText('Gestión Comercial')).toBeVisible();
    await expect(page.getByText('Gestión Integral')).toBeVisible();
  });

  test('navigates to process detail and shows documents', async ({ page }) => {
    await page.goto('/admin/processes');

    await page.getByText('Gestión Comercial').click();

    await expect(page.getByText('DOC-001')).toBeVisible();
    await expect(page.getByText('Manual de Calidad')).toBeVisible();
  });
});

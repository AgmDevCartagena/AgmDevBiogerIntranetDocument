import { test, expect } from '@playwright/test';
import { mockApiAsAdmin } from './fixtures';

test.describe('Documents page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiAsAdmin(page);
  });

  test('displays documents with search', async ({ page }) => {
    await page.goto('/historical');

    await expect(page.getByText('Documentos')).toBeVisible();
    await expect(page.getByText('DOC-001')).toBeVisible();
    await expect(page.getByText('Manual de Calidad')).toBeVisible();
    await expect(page.getByText('DOC-002')).toBeVisible();
  });

  test('search input is visible', async ({ page }) => {
    await page.goto('/historical');

    await expect(
      page.getByPlaceholder(
        'Buscar por nombre de proceso, código o nombre de documento...',
      ),
    ).toBeVisible();
  });
});

import { test, expect } from '@playwright/test';
import { mockApiAsAdmin } from './fixtures';

test.describe('Admin users page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiAsAdmin(page);
  });

  test('displays users table', async ({ page }) => {
    await page.goto('/admin/users');

    await expect(page.getByText('Usuarios', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('cell', { name: 'Admin', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('cell', { name: 'admin@test.com' }),
    ).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Editor User' })).toBeVisible();
    await expect(
      page.getByRole('cell', { name: 'editor@test.com' }),
    ).toBeVisible();
  });

  test('opens create user dialog', async ({ page }) => {
    await page.goto('/admin/users');

    await page.getByRole('button', { name: 'Nuevo usuario' }).click();

    await expect(
      page.getByText('Complete los campos para crear un nuevo usuario.'),
    ).toBeVisible();
  });
});

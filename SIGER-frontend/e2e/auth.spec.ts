import { test, expect } from '@playwright/test';
import { mockApiAsGuest } from './fixtures';

test.describe('Auth page', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiAsGuest(page);
  });

  test('shows login form', async ({ page }) => {
    await page.goto('/auth');

    await expect(page.getByText('Inicia sesión en tu cuenta')).toBeVisible();
    await expect(page.getByPlaceholder('m@example.com')).toBeVisible();
    await expect(page.getByPlaceholder('Ingrese su contraseña')).toBeVisible();
    await expect(
      page.getByRole('button', { name: /iniciar sesión/i }),
    ).toBeVisible();
  });

  test('shows error with wrong credentials', async ({ page }) => {
    await page.goto('/auth');

    await page.getByPlaceholder('m@example.com').fill('bad@test.com');
    await page.getByPlaceholder('Ingrese su contraseña').fill('wrong');
    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    await expect(page.getByText('Credenciales inválidas')).toBeVisible();
  });

  test('successful login redirects to admin', async ({ page }) => {
    await page.goto('/auth');

    await page.getByPlaceholder('m@example.com').fill('admin@test.com');
    await page.getByPlaceholder('Ingrese su contraseña').fill('password');
    await page.getByRole('button', { name: /iniciar sesión/i }).click();

    // After login, should navigate away from /auth
    await page.waitForURL((url) => !url.pathname.includes('/auth'));
  });
});

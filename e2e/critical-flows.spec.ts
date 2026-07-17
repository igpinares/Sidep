import { test, expect } from '@playwright/test';

const DEMO_RUT = process.env.E2E_RUT || '12.345.678-5';
const DEMO_PASSWORD = process.env.E2E_PASSWORD || 'SidepDemo2026!';

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login');
  await page.locator('input[name="rut"]').fill(DEMO_RUT);
  await page.locator('input[name="password"]').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: /Ingresar al Sistema/i }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 });
}

test.describe('Flujos críticos SIDEP', () => {
  test('login con usuario demo', async ({ page }) => {
    await login(page);
    await expect(page.locator('app-main-layout, app-dashboard').first()).toBeVisible({ timeout: 15_000 });
  });

  test('login → partes → checklist', async ({ page }) => {
    await login(page);

    await page.goto('/partes');
    await expect(page).toHaveURL(/\/partes/, { timeout: 15_000 });
    await expect(page.locator('h1, h2').filter({ hasText: /parte/i }).first()).toBeVisible({
      timeout: 15_000,
    });

    await page.goto('/checklist');
    await expect(page).toHaveURL(/\/checklist/, { timeout: 15_000 });
    await expect(page.locator('body')).toContainText(/checklist/i, { timeout: 15_000 });
  });

  test('health API', async ({ request }) => {
    const api = process.env.E2E_API_URL || 'http://localhost:3000';
    const res = await request.get(`${api}/api/health`);
    expect([200, 503]).toContain(res.status());
    const body = await res.json();
    expect(body.servicio).toBe('SIDEP API');
  });
});

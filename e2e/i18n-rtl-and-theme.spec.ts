import { expect, test } from '@playwright/test';
import { closeDbPool, resetAndSeedDatabase } from './helpers/db.js';

test.describe('i18n/RTL switching and Dual-Theme toggling', () => {
  test.beforeEach(async () => {
    await resetAndSeedDatabase();
  });

  test.afterAll(async () => {
    await closeDbPool();
  });

  test('switches EN (LTR) to AR (RTL) and back via cookie without URL prefix changes', async ({
    page,
  }) => {
    await page.goto('/');

    const html = page.locator('html');
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(page.getByText('Public Library Catalog')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');

    // Toggle to Arabic (RTL)
    await page.getByRole('button', { name: 'Switch language to Arabic' }).click();
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(page.getByText('فهرس المكتبة العام')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');

    // Cookie persists across full page reload
    await page.reload();
    await expect(html).toHaveAttribute('lang', 'ar');
    await expect(html).toHaveAttribute('dir', 'rtl');
    await expect(page.getByText('فهرس المكتبة العام')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');

    // Toggle back to English (LTR)
    await page.getByRole('button', { name: 'التبديل إلى اللغة الإنجليزية' }).click();
    await expect(html).toHaveAttribute('lang', 'en');
    await expect(html).toHaveAttribute('dir', 'ltr');
    await expect(page.getByText('Public Library Catalog')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('toggles Dark and Light themes via ThemeToggle and updates html .dark class', async ({
    page,
  }) => {
    await page.goto('/');

    const html = page.locator('html');

    // Default theme is dark; wait for client-mounted icon before clicking
    const switchToLightBtn = page.getByRole('button', { name: 'Switch to light mode' });
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(switchToLightBtn.locator('svg')).toBeVisible();

    // Switch to Light mode
    await switchToLightBtn.click();
    await expect(html).not.toHaveClass(/\bdark\b/);
    const switchToDarkBtn = page.getByRole('button', { name: 'Switch to dark mode' });
    await expect(switchToDarkBtn).toBeVisible();

    // Switch back to Dark mode
    await switchToDarkBtn.click();
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(switchToLightBtn).toBeVisible();
  });
});

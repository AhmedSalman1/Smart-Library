import { expect, test } from '@playwright/test';
import { closeDbPool, resetAndSeedDatabase } from './helpers/db.js';

test.describe('Guest catalog browsing, filtering, and route guards', () => {
  test.beforeEach(async () => {
    await resetAndSeedDatabase();
  });

  test.afterAll(async () => {
    await closeDbPool();
  });

  test('browses catalog, searches, filters by category and availability, opens book details, and redirects unauthenticated borrow to /login', async ({
    page,
  }) => {
    await page.goto('/');

    // Seeded books render on the public catalog
    await expect(page.getByRole('heading', { name: 'Clean Architecture' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Palace Walk' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'The Art of Computer Programming, Vol. 1' }),
    ).toBeVisible();

    // Search by title
    const searchInput = page.getByRole('searchbox', { name: 'Search' });
    await searchInput.fill('Dune');
    await expect(page.getByRole('heading', { name: 'Dune' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Clean Architecture' })).toBeHidden();

    // Search by author
    await searchInput.fill('Naguib Mahfouz');
    await expect(page.getByRole('heading', { name: 'Palace Walk' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Dune' })).toBeHidden();

    // Clear search
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(page.getByRole('heading', { name: 'Clean Architecture' })).toBeVisible();

    // Filter by category (Technology)
    await page.getByRole('combobox', { name: 'Category' }).click();
    await page.getByRole('option', { name: 'Technology' }).click();
    await expect(page.getByRole('heading', { name: 'Clean Architecture' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'The Art of Computer Programming, Vol. 1' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Palace Walk' })).toBeHidden();

    // Filter by availability (hides 0-copy Knuth volume)
    await page.getByRole('switch', { name: 'Available only' }).click();
    await expect(
      page.getByRole('heading', { name: 'The Art of Computer Programming, Vol. 1' }),
    ).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Clean Architecture' })).toBeVisible();

    // Open Book Details dialog for Clean Architecture
    const cleanArchCard = page.locator('div', {
      has: page.getByRole('heading', { name: 'Clean Architecture' }),
    });
    await cleanArchCard.getByRole('button', { name: 'View Details' }).first().click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('978-0134494166')).toBeVisible();
    await expect(dialog.getByText('4 of 4 copies available')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();

    // Unauthenticated "Sign in to borrow" navigates to /login
    await cleanArchCard.getByRole('link', { name: 'Sign in to borrow' }).first().click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('redirects Guest away from protected member and librarian routes to /login', async ({
    page,
  }) => {
    const protectedRoutes = ['/my-loans', '/my-fines', '/librarian/loans', '/librarian/fines'];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(route)}`));
    }
  });
});

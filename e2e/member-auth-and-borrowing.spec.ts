import { expect, test, type Page } from '@playwright/test';
import { closeDbPool, resetAndSeedDatabase } from './helpers/db.js';

async function borrowBookFromCatalog(page: Page, bookTitle: string): Promise<void> {
  await page.getByRole('button', { name: `Borrow ${bookTitle}` }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Confirm Borrow' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Confirm Borrow' }).click();
  await expect(dialog.getByRole('heading', { name: 'Book borrowed successfully' })).toBeVisible();

  await dialog.getByRole('button', { name: 'Close' }).first().click();
  await expect(dialog).toBeHidden();
}

test.describe('Member registration, borrowing rules, and role guards', () => {
  test.beforeEach(async () => {
    await resetAndSeedDatabase();
  });

  test.afterAll(async () => {
    await closeDbPool();
  });

  test('registers a new Member, borrows books, verifies copy decrement, duplicate block, 3-book limit, and Librarian route guard', async ({
    page,
  }) => {
    // Register a new Member
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Sara Member');
    await page.getByLabel('Email Address').fill('sara.member@example.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: 'Create Account' }).click();

    // Redirected to catalog with Member navigation visible
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('link', { name: 'My Loans' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'My Fines' })).toBeVisible();

    // Verify initial availability for Clean Architecture (4 / 4 Available)
    const cleanArchHeading = page.getByRole('heading', { name: 'Clean Architecture' });
    await expect(cleanArchHeading).toBeVisible();
    await expect(page.getByText('4 / 4 Available').first()).toBeVisible();

    // Borrow Clean Architecture
    await borrowBookFromCatalog(page, 'Clean Architecture');

    // Verify availableCopies decremented to 3 / 4 Available and duplicate-book UI block
    await expect(page.getByText('3 / 4 Available').first()).toBeVisible();
    const alreadyBorrowedBtn = page.getByRole('button', {
      name: 'You already have an active loan for this book.',
    });
    await expect(alreadyBorrowedBtn).toBeDisabled();
    await expect(alreadyBorrowedBtn).toContainText('Already Borrowed');

    // Verify loan appears on /my-loans with 1 / 3 active KPI
    await page.getByRole('link', { name: 'My Loans' }).click();
    await expect(page).toHaveURL(/\/my-loans$/);
    await expect(page.getByRole('heading', { name: 'My Loans' })).toBeVisible();
    await expect(page.getByText('1 / 3')).toBeVisible();
    await expect(page.getByText('Clean Architecture')).toBeVisible();

    // Return to catalog and borrow 2 more distinct books to hit the 3-book concurrent limit
    await page.getByRole('link', { name: 'Catalog', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    await borrowBookFromCatalog(page, 'Dune');
    await borrowBookFromCatalog(page, '1984');

    // Verify 3-book limit blocking UI feedback on remaining available books
    const limitReachedButtons = page.getByRole('button', {
      name: 'You have reached the maximum of 3 concurrent active loans.',
    });
    await expect(limitReachedButtons.first()).toBeDisabled();
    await expect(limitReachedButtons.first()).toContainText('Limit Reached');

    // Verify Member cannot access Librarian routes (redirected to /)
    await page.goto('/librarian/loans');
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/librarian/fines');
    await expect(page).toHaveURL(/\/$/);
  });
});

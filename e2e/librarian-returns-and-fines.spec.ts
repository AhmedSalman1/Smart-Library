import { expect, test, type Page } from '@playwright/test';
import {
  closeDbPool,
  createOverdueActiveLoan,
  resetAndSeedDatabase,
  SEED_LIBRARIAN,
} from './helpers/db.js';

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page.getByRole('link', { name: 'Sign In', exact: true })).toBeVisible();
}

test.describe('Librarian returns, overdue fine creation, borrowing block, and fine settlement', () => {
  test.beforeEach(async () => {
    await resetAndSeedDatabase();
  });

  test.afterAll(async () => {
    await closeDbPool();
  });

  test('processes on-time and overdue returns, enforces unpaid-fine borrowing block, and settles fine via Mark Paid', async ({
    page,
  }) => {
    const memberEmail = 'omar.reader@example.com';
    const memberPassword = 'Password123!';

    // 1. Register Member and borrow "Dune" on-time
    await page.goto('/register');
    await page.getByLabel('Full Name').fill('Omar Reader');
    await page.getByLabel('Email Address').fill(memberEmail);
    await page.getByLabel('Password').fill(memberPassword);
    await page.getByRole('button', { name: 'Create Account' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: 'Borrow Dune' }).click();
    const borrowDialog = page.getByRole('dialog');
    await borrowDialog.getByRole('button', { name: 'Confirm Borrow' }).click();
    await expect(
      borrowDialog.getByRole('heading', { name: 'Book borrowed successfully' }),
    ).toBeVisible();
    await borrowDialog.getByRole('button', { name: 'Close' }).first().click();

    // Seed an overdue active loan (4 days late -> 20 EGP fine on return)
    await createOverdueActiveLoan({
      memberEmail,
      bookTitle: 'Clean Architecture',
      lateDays: 4,
    });

    await signOut(page);

    // 2. Log in as seeded Librarian
    await signIn(page, SEED_LIBRARIAN.email, SEED_LIBRARIAN.password);
    await expect(page).toHaveURL(/\/librarian\/loans$/);
    await expect(page.getByRole('heading', { name: 'Manage Returns' })).toBeVisible();

    // 3. Confirm on-time return for "Dune"
    const duneRow = page.locator('tr', { hasText: 'Dune' });
    await expect(duneRow).toBeVisible();
    await duneRow.getByRole('button', { name: 'Confirm Return' }).click();

    const returnDialog = page.getByRole('dialog');
    await expect(returnDialog.getByRole('heading', { name: 'Confirm Book Return' })).toBeVisible();
    await returnDialog.getByRole('button', { name: 'Confirm Return' }).click();
    await expect(returnDialog).toBeHidden();
    await expect(page.getByText('Return confirmed for "Dune"')).toBeVisible();
    await expect(page.getByText(/No overdue fine was generated\./)).toBeVisible();

    // 4. Confirm overdue return for "Clean Architecture" (4 late days -> 20 EGP)
    const overdueRow = page.locator('tr', { hasText: 'Clean Architecture' });
    await expect(overdueRow).toBeVisible();
    await overdueRow.getByRole('button', { name: 'Confirm Return' }).click();

    await expect(returnDialog.getByRole('heading', { name: 'Confirm Book Return' })).toBeVisible();
    await expect(returnDialog.getByText('Overdue fine will be finalized')).toBeVisible();
    await expect(returnDialog.getByText(/4 days overdue/)).toBeVisible();
    await returnDialog.getByRole('button', { name: 'Confirm Return' }).click();
    await expect(returnDialog).toBeHidden();
    await expect(page.getByText('Return confirmed for "Clean Architecture"')).toBeVisible();
    await expect(page.getByText(/4 late days/)).toBeVisible();

    // 5. Verify unpaid fine appears on /librarian/fines
    await page.getByRole('link', { name: 'Fines', exact: true }).click();
    await expect(page).toHaveURL(/\/librarian\/fines$/);
    await expect(page.getByRole('heading', { name: 'Manage Fines' })).toBeVisible();

    const fineRow = page.locator('tr', { hasText: 'Clean Architecture' });
    await expect(fineRow).toBeVisible();
    await expect(fineRow.getByText('Unpaid')).toBeVisible();
    await expect(fineRow.getByRole('button', { name: 'Mark Paid' })).toBeVisible();

    await signOut(page);

    // 6. Log in as Member: verify unpaid fine on /my-fines and borrowing block on /
    await signIn(page, memberEmail, memberPassword);
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('link', { name: 'My Fines' }).click();
    await expect(page).toHaveURL(/\/my-fines$/);
    await expect(
      page.getByText('Borrowing is currently blocked by unpaid fines'),
    ).toBeVisible();
    await expect(page.getByText('Clean Architecture')).toBeVisible();

    await page.getByRole('link', { name: 'Catalog', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: 'Borrow Palace Walk' }).click();
    const blockedDialog = page.getByRole('dialog');
    await blockedDialog.getByRole('button', { name: 'Confirm Borrow' }).click();
    await expect(
      blockedDialog.getByRole('alert'),
    ).toContainText('You cannot borrow new books while you have unpaid fines.');
    await blockedDialog.getByRole('button', { name: 'Cancel' }).click();

    await signOut(page);

    // 7. Log in as Librarian and settle the fine via Mark Paid
    await signIn(page, SEED_LIBRARIAN.email, SEED_LIBRARIAN.password);
    await expect(page).toHaveURL(/\/librarian\/loans$/);

    await page.getByRole('link', { name: 'Fines', exact: true }).click();
    await expect(page).toHaveURL(/\/librarian\/fines$/);

    const unpaidFineRow = page.locator('tr', { hasText: 'Clean Architecture' });
    await unpaidFineRow.getByRole('button', { name: 'Mark Paid' }).click();

    const payDialog = page.getByRole('dialog');
    await expect(payDialog.getByRole('heading', { name: 'Confirm Fine Payment' })).toBeVisible();
    await payDialog.getByRole('button', { name: 'Mark Paid' }).click();
    await expect(payDialog).toBeHidden();
    await expect(page.getByText(/marked as paid for Omar Reader/)).toBeVisible();
    await expect(unpaidFineRow.getByText('Settled')).toBeVisible();

    await signOut(page);

    // 8. Log in as Member again and verify borrowing is unblocked
    await signIn(page, memberEmail, memberPassword);
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole('button', { name: 'Borrow Palace Walk' }).click();
    const unblockedDialog = page.getByRole('dialog');
    await unblockedDialog.getByRole('button', { name: 'Confirm Borrow' }).click();
    await expect(
      unblockedDialog.getByRole('heading', { name: 'Book borrowed successfully' }),
    ).toBeVisible();
  });
});

import { test, expect } from '@playwright/test';

test.describe('Contacts Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Contacts User');
    await page.fill('input[name="email"]', 'contacts@test.com');
    await page.fill('input[name="phone"]', '+919876543210');
    await page.fill('input[name="password"]', 'ContactsPass123!');
    await page.fill('input[name="confirmPassword"]', 'ContactsPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
    await page.click('text=Contacts');
  });

  test('adds new contact', async ({ page }) => {
    await page.click('text=Add Contact');

    await page.fill('input[name="name"]', 'Emergency Contact');
    await page.fill('input[name="phone"]', '+919876543211');
    await page.fill('input[name="email"]', 'emergency@example.com');
    await page.fill('input[name="relationship"]', 'Family');
    await page.click('button[type="submit"]');

    await expect(page.locator('text=Emergency Contact')).toBeVisible();
    await expect(page.locator('text=+919876543211')).toBeVisible();
    await expect(page.locator('text=Family')).toBeVisible();
  });

  test('validates required fields', async ({ page }) => {
    await page.click('text=Add Contact');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Name and phone are required')).toBeVisible();
  });

  test('deletes contact', async ({ page }) => {
    // Add contact first
    await page.click('text=Add Contact');
    await page.fill('input[name="name"]', 'To Delete');
    await page.fill('input[name="phone"]', '+919876543212');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=To Delete')).toBeVisible();

    // Delete
    page.on('dialog', dialog => dialog.accept());
    await page.click('button[aria-label="Delete contact"]');
    await expect(page.locator('text=To Delete')).not.toBeVisible();
  });

  test('shows empty state when no contacts', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Empty Contacts User');
    await page.fill('input[name="email"]', 'empty@test.com');
    await page.fill('input[name="phone"]', '+919876543220');
    await page.fill('input[name="password"]', 'EmptyPass123!');
    await page.fill('input[name="confirmPassword"]', 'EmptyPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
    await page.click('text=Contacts');

    await expect(page.locator('text=No trusted contacts yet')).toBeVisible();
  });
});
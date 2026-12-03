import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('register new user', async ({ page }) => {
    await page.click('text=Create an account');
    await expect(page).toHaveURL('/register');

    await page.fill('input[name="fullName"]', 'E2E Test User');
    await page.fill('input[name="email"]', 'e2e@test.com');
    await page.fill('input[name="phone"]', '+919876543210');
    await page.fill('input[name="password"]', 'E2EPass123!');
    await page.fill('input[name="confirmPassword"]', 'E2EPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('text=Welcome, E2E Test User')).toBeVisible();
  });

  test('login with existing user', async ({ page }) => {
    // First register
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Login Test');
    await page.fill('input[name="email"]', 'login@test.com');
    await page.fill('input[name="phone"]', '+919876543211');
    await page.fill('input[name="password"]', 'LoginPass123!');
    await page.fill('input[name="confirmPassword"]', 'LoginPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Logout
    await page.click('button:has-text("Logout")');
    await expect(page).toHaveURL('/login');

    // Login again
    await page.fill('input[name="email"]', 'login@test.com');
    await page.fill('input[name="password"]', 'LoginPass123!');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('text=Welcome, Login Test')).toBeVisible();
  });

  test('rejects invalid login', async ({ page }) => {
    await page.fill('input[name="email"]', 'wrong@test.com');
    await page.fill('input[name="password"]', 'wrongpass');
    await page.click('button[type="submit"]');

    await expect(page.locator('.form-error')).toBeVisible();
  });

  test('protected routes redirect to login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL('/login');

    await page.goto('/contacts');
    await expect(page).toHaveURL('/login');

    await page.goto('/alerts');
    await expect(page).toHaveURL('/login');

    await page.goto('/profile');
    await expect(page).toHaveURL('/login');

    await page.goto('/settings');
    await expect(page).toHaveURL('/login');
  });
});
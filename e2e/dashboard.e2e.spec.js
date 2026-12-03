import { test, expect } from '@playwright/test';

test.describe('Dashboard & SOS Alert', () => {
  test.beforeEach(async ({ page }) => {
    // Register and login
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Dashboard User');
    await page.fill('input[name="email"]', 'dashboard@test.com');
    await page.fill('input[name="phone"]', '+919876543210');
    await page.fill('input[name="password"]', 'DashPass123!');
    await page.fill('input[name="confirmPassword"]', 'DashPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('displays dashboard with SOS button', async ({ page }) => {
    await expect(page.locator('text=Confidence in every step')).toBeVisible();
    await expect(page.locator('button.sos-button')).toBeVisible();
    await expect(page.locator('text=Emergency Alert')).toBeVisible();
  });

  test('SOS button triggers confirmation modal', async ({ page }) => {
    await page.click('button.sos-button');
    await expect(page.locator('text=Emergency Alert')).toBeVisible();
    await expect(page.locator('text=Send SOS Alert')).toBeVisible();
    await expect(page.locator('text=Cancel')).toBeVisible();
  });

  test('cancelling SOS closes modal', async ({ page }) => {
    await page.click('button.sos-button');
    await page.click('text=Cancel');
    await expect(page.locator('text=Emergency Alert')).not.toBeVisible();
  });

  test('triggering SOS with location permission', async ({ page }) => {
    // Grant geolocation permission
    await page.context().grantPermissions(['geolocation']);

    await page.click('button.sos-button');
    await page.click('text=Send SOS Alert');

    // Should show success message
    await expect(page.locator('text=SOS alert sent')).toBeVisible();

    // Should show map
    await expect(page.locator('.leaflet-container')).toBeVisible();

    // Should show tracking banner
    await expect(page.locator('text=Live location tracking active')).toBeVisible();
  });

  test('stats display correctly', async ({ page }) => {
    await expect(page.locator('text=Trusted Contacts')).toBeVisible();
    await expect(page.locator('text=Active Alerts')).toBeVisible();
    await expect(page.locator('text=Total Alerts')).toBeVisible();
  });

  test('navigation links work', async ({ page }) => {
    await page.click('text=Contacts');
    await expect(page).toHaveURL('/contacts');

    await page.click('text=Alert History');
    await expect(page).toHaveURL('/alerts');

    await page.click('text=Profile');
    await expect(page).toHaveURL('/profile');

    await page.click('text=Settings');
    await expect(page).toHaveURL('/settings');
  });
});
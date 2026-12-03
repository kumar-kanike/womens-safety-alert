import { test, expect } from '@playwright/test';

test.describe('Alert History', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Alerts User');
    await page.fill('input[name="email"]', 'alerts@test.com');
    await page.fill('input[name="phone"]', '+919876543210');
    await page.fill('input[name="password"]', 'AlertsPass123!');
    await page.fill('input[name="confirmPassword"]', 'AlertsPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');

    // Add a contact for notifications
    await page.click('text=Contacts');
    await page.click('text=Add Contact');
    await page.fill('input[name="name"]', 'Alert Contact');
    await page.fill('input[name="phone"]', '+919876543211');
    await page.fill('input[name="email"]', 'alertcontact@example.com');
    await page.click('button[type="submit"]');

    // Trigger SOS
    await page.click('text=Dashboard');
    await page.context().grantPermissions(['geolocation']);
    await page.click('button.sos-button');
    await page.click('text=Send SOS Alert');
    await expect(page.locator('text=SOS alert sent')).toBeVisible();

    // Go to alerts page
    await page.click('text=Alert History');
  });

  test('displays alert history', async ({ page }) => {
    await expect(page.locator('text=Alert History')).toBeVisible();
    await expect(page.locator('text=Sent')).toBeVisible();
  });

  test('expand alert shows details', async ({ page }) => {
    await page.click('text=View Notifications');

    // Should show map
    await expect(page.locator('.leaflet-container')).toBeVisible();

    // Should show notification details
    await expect(page.locator('text=SMS')).toBeVisible();
    await expect(page.locator('text=EMAIL')).toBeVisible();
  });

  test('resolve alert', async ({ page }) => {
    await page.click('text=Resolve');
    await expect(page.locator('text=Resolved')).toBeVisible();
  });

  test('cancel alert (if still active)', async ({ page }) => {
    // Trigger another SOS
    await page.click('text=Dashboard');
    await page.click('button.sos-button');
    await page.click('text=Send SOS Alert');
    await expect(page.locator('text=SOS alert sent')).toBeVisible();
    await page.click('text=Alert History');

    // Cancel the new alert
    await page.click('text=Cancel');
    await expect(page.locator('text=Cancelled')).toBeVisible();
  });

  test('empty state for new user', async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'New Alerts User');
    await page.fill('input[name="email"]', 'newalerts@test.com');
    await page.fill('input[name="phone"]', '+919876543220');
    await page.fill('input[name="password"]', 'NewAlertsPass123!');
    await page.fill('input[name="confirmPassword"]', 'NewAlertsPass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
    await page.click('text=Alert History');

    await expect(page.locator('text=No alerts yet')).toBeVisible();
  });
});
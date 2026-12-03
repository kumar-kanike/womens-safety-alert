import { test, expect } from '@playwright/test';

test.describe('Profile & Settings', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/register');
    await page.fill('input[name="fullName"]', 'Profile User');
    await page.fill('input[name="email"]', 'profile@test.com');
    await page.fill('input[name="phone"]', '+919876543210');
    await page.fill('input[name="password"]', 'ProfilePass123!');
    await page.fill('input[name="confirmPassword"]', 'ProfilePass123!');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('displays profile information', async ({ page }) => {
    await page.click('text=Profile');
    await expect(page.locator('text=Profile User')).toBeVisible();
    await expect(page.locator('text=profile@test.com')).toBeVisible();
  });

  test('edits profile', async ({ page }) => {
    await page.click('text=Profile');
    await page.click('text=Edit Profile');

    await page.fill('input[name="name"]', 'Updated Profile User');
    await page.fill('input[name="phone"]', '+919876543215');
    await page.click('button:has-text("Save Changes")');

    await expect(page.locator('text=Profile updated successfully')).toBeVisible();
    await expect(page.locator('text=Updated Profile User')).toBeVisible();
    await expect(page.locator('text=+919876543215')).toBeVisible();
  });

  test('cancels profile edit', async ({ page }) => {
    await page.click('text=Profile');
    await page.click('text=Edit Profile');
    await page.fill('input[name="name"]', 'Cancelled Edit');
    await page.click('button:has-text("Cancel")');

    await expect(page.locator('text=Profile User')).toBeVisible();
    await expect(page.locator('text=Cancelled Edit')).not.toBeVisible();
  });

  test('changes password in settings', async ({ page }) => {
    await page.click('text=Settings');
    await page.click('text=Change Password');

    await page.fill('input[name="currentPassword"]', 'ProfilePass123!');
    await page.fill('input[name="newPassword"]', 'NewProfilePass123!');
    await page.fill('input[name="confirmPassword"]', 'NewProfilePass123!');
    await page.click('button:has-text("Change Password")');

    await expect(page.locator('text=Password changed successfully')).toBeVisible();

    // Verify new password works
    await page.click('text=Logout');
    await page.fill('input[name="email"]', 'profile@test.com');
    await page.fill('input[name="password"]', 'NewProfilePass123!');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
  });

  test('delete account requires confirmation', async ({ page }) => {
    await page.click('text=Settings');
    await page.click('text=Delete Account');

    // Without typing DELETE, should show error
    await page.click('button:has-text("Delete My Account")');
    await expect(page.locator('text=Please type DELETE to confirm')).toBeVisible();

    // Type DELETE
    await page.fill('input[placeholder="DELETE"]', 'DELETE');
    await page.click('button:has-text("Delete My Account")');

    // Should redirect to login
    await expect(page).toHaveURL('/login');
  });
});
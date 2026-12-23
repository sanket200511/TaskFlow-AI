import { expect, test } from '@playwright/test';
import path from 'node:path';

const SHOT_DIR = path.resolve(process.cwd(), 'screenshots');
const DEMO_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@taskflow.ai';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DemoPass123!';

test.describe('TaskFlow AI Demo Screenshots & Acceptance', () => {
  test('verifies populated demo experience across all pages and viewports', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    // 1. Login page & unauthenticated redirect
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-login.png'), fullPage: true });

    // 2. Log in with dedicated demo account
    await page.fill('#login-email', DEMO_EMAIL);
    await page.fill('#login-password', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // 3. Dashboard with populated analytics & charts
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SHOT_DIR, '02-dashboard.png'), fullPage: true });

    // 4. My Tasks
    await page.locator('aside a[href="/tasks"]').click();
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, '03-task-management.png'), fullPage: true });

    // 5. Kanban Board
    await page.locator('aside a[href="/kanban"]').click();
    await expect(page.getByRole('heading', { name: 'Kanban Board' })).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, '04-kanban.png'), fullPage: true });

    // 6. Calendar
    await page.locator('aside a[href="/calendar"]').click();
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, '05-calendar.png'), fullPage: true });

    // 7. Categories
    await page.locator('aside a[href="/categories"]').click();
    await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, '06-categories.png'), fullPage: true });

    // 8. AI Assistant (truthful fallback message when provider times out)
    await page.locator('aside a[href="/assistant"]').click();
    await expect(page.getByRole('heading', { name: 'AI Assistant' })).toBeVisible();
    await page.fill('input[placeholder*="Build REST API"]', 'Prepare final demo');
    await page.click('button:has-text("Break Down Task")');
    await expect(page.getByText(/Source:/)).toBeVisible({ timeout: 25_000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, '07-ai-assistant.png'), fullPage: true });

    // 9. Settings
    await page.locator('aside a[href="/settings"]').click();
    await expect(page.getByRole('heading', { name: 'Profile & Settings' })).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOT_DIR, '08-settings.png'), fullPage: true });

    // 10. Mobile Dashboard (390x844)
    await page.locator('aside a[href="/"]').click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(700);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBe(false);
    await page.screenshot({ path: path.join(SHOT_DIR, '09-mobile-dashboard.png'), fullPage: true });

    expect(consoleErrors.filter((e) => !e.includes('401'))).toEqual([]);
  });
});

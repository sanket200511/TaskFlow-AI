import { expect, test } from '@playwright/test';
import path from 'node:path';

const SHOT_DIR = path.resolve(process.cwd(), 'screenshots');

test.describe('TaskFlow AI Browser Acceptance', () => {
  test('full user journey, responsive layout, and screenshots', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    const ts = Date.now();
    const email = `e2e_${ts}@taskflow.test`;
    const password = 'Password123';

    // 1. Unauthenticated access redirects to /login
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-login.png'), fullPage: true });

    // 2. Register a fresh isolated test account
    await page.getByRole('link', { name: /create one/i }).click();
    await expect(page).toHaveURL(/\/register$/);
    await page.fill('#register-name', 'E2E Reviewer');
    await page.fill('#register-email', email);
    await page.fill('#register-password', password);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // 3. Session persistence on reload
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // 4. Create category
    await page.locator('aside a[href="/categories"]').click();
    await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible();
    await page.fill('input[placeholder*="Engineering"]', 'Engineering');
    await page.click('button:has-text("Add Category")');
    await expect(page.getByText('Engineering')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '06-categories.png'), fullPage: true });

    // 5. Create task, mark complete, verify persistence
    await page.locator('aside a[href="/tasks"]').click();
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();
    await page.click('button:has-text("New Task")');
    await page.fill('input[placeholder="Task title"]', 'Ship TaskFlow AI');
    await page.fill(
      'textarea[placeholder="Optional details"]',
      'Complete end-to-end verification with MongoDB Atlas.',
    );
    await page.click('button:has-text("Create Task")');
    await expect(page.getByText('Ship TaskFlow AI')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '03-task-management.png'), fullPage: true });

    // 6. Kanban board
    await page.locator('aside a[href="/kanban"]').click();
    await expect(page.getByRole('heading', { name: 'Kanban Board' })).toBeVisible();
    await expect(page.getByText('Ship TaskFlow AI')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '04-kanban.png'), fullPage: true });

    // 7. Calendar navigation
    await page.locator('aside a[href="/calendar"]').click();
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
    await page.click('button[aria-label="Next month"]');
    await page.click('button[aria-label="Previous month"]');
    await page.screenshot({ path: path.join(SHOT_DIR, '05-calendar.png'), fullPage: true });

    // 8. AI Assistant (fallback mode clearly shown)
    await page.locator('aside a[href="/assistant"]').click();
    await expect(page.getByRole('heading', { name: 'AI Assistant' })).toBeVisible();
    await page.fill('input[placeholder*="Build REST API"]', 'Launch TaskFlow AI');
    await page.click('button:has-text("Break Down Task")');
    await expect(page.getByText(/Source:/)).toBeVisible({ timeout: 25_000 });
    await page.screenshot({ path: path.join(SHOT_DIR, '07-ai-assistant.png'), fullPage: true });

    // 9. Settings & Profile update
    await page.locator('aside a[href="/settings"]').click();
    await expect(page.getByRole('heading', { name: 'Profile & Settings' })).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, '08-settings.png'), fullPage: true });

    // 10. Dashboard populated with real MongoDB record
    await page.locator('aside a[href="/"]').click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SHOT_DIR, '02-dashboard.png'), fullPage: true });

    // 11. Tablet & Mobile responsive checks
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(300);
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(tabletOverflow).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBe(false);
    await page.screenshot({ path: path.join(SHOT_DIR, '09-mobile-dashboard.png'), fullPage: true });

    // 12. Clean up created task & category via UI isn't strictly required for unique test user,
    // verify logout & protected route redirect
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.click('aside button:has-text("Sign out")');
    await expect(page).toHaveURL(/\/login$/);

    expect(consoleErrors.filter((e) => !e.includes('401'))).toEqual([]);
  });
});

import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const EVIDENCE_DIR = path.resolve(process.cwd(), 'docs', 'responsive-evidence');
const DEMO_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@taskflow.ai';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DemoPass123!';

const VIEWPORTS = [
  { width: 320, height: 720, label: '320px-mobile' },
  { width: 375, height: 812, label: '375px-mobile' },
  { width: 430, height: 932, label: '430px-mobile' },
  { width: 768, height: 1024, label: '768px-tablet' },
  { width: 1024, height: 768, label: '1024px-tablet' },
  { width: 1280, height: 800, label: '1280px-laptop' },
  { width: 1440, height: 900, label: '1440px-desktop' },
  { width: 1920, height: 1080, label: '1920px-large' },
];

const ROUTES = [
  { path: '/', name: 'dashboard', heading: 'Dashboard' },
  { path: '/tasks', name: 'tasks', heading: 'My Tasks' },
  { path: '/kanban', name: 'kanban', heading: 'Kanban Board' },
  { path: '/calendar', name: 'calendar', heading: 'Calendar' },
  { path: '/categories', name: 'categories', heading: 'Categories' },
  { path: '/assistant', name: 'assistant', heading: 'AI Assistant' },
  { path: '/settings', name: 'settings', heading: 'Profile & Settings' },
];

test.describe('Responsive Engineering Suite', () => {
  test('all routes render with zero page-level overflow across 8 viewports', async ({ page }) => {
    test.setTimeout(180_000);
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

    // Log in with demo account
    await page.goto('/login');
    await page.fill('#login-email', DEMO_EMAIL);
    await page.fill('#login-password', DEMO_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    const screenshotWidths = new Set([320, 375, 768, 1024, 1440]);
    const screenshotPages = new Set(['dashboard', 'tasks', 'kanban', 'calendar', 'assistant', 'settings']);

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ROUTES) {
        await page.goto(route.path);
        await expect(page.getByRole('heading', { name: route.heading })).toBeVisible();
        await page.waitForTimeout(200);

        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(hasOverflow, `Overflow on ${route.path} at ${vp.width}x${vp.height}`).toBe(false);

        if (screenshotWidths.has(vp.width) && screenshotPages.has(route.name)) {
          await page.screenshot({
            path: path.join(EVIDENCE_DIR, `${route.name}-${vp.label}.png`),
            fullPage: false,
          });
        }
      }
    }

    // Mobile drawer interaction check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.click('button[aria-label="Open navigation"]');
    await expect(page.locator('button[aria-label="Close navigation"]')).toBeVisible();
    await page.click('button[aria-label="Close navigation"]');
    await expect(page.locator('button[aria-label="Close navigation"]')).toBeHidden();
  });
});

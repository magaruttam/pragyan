import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { preparePage } from './fixtures';

function paths(file: string) {
  return [...readFileSync(file, 'utf8').matchAll(/\bpath:\s*'([^']*)'/g)].map((match) => match[1]);
}

const examples: Record<string, string> = {
  'news/:slug': 'news/learning-stories',
  'events/:slug': 'events/school-activities',
  'notices/:slug': 'notices/school-notice',
  '**': 'visual-not-found',
};

const publicPaths = paths('src/app/app.routes.ts').filter((path) => path !== 'admin');
const adminPaths = paths('src/app/features/admin/admin.routes.ts');
const routes = new Set([
  ...publicPaths.map((path) => '/' + (examples[path] ?? path)),
  ...adminPaths.map((path) => (path ? '/admin/' + path.replace(':id', '1') : '/admin')),
]);
const redirects: Record<string, string> = {
  '/admin': '/admin/dashboard',
  '/admin/public-photos': '/admin/hero-slides',
};

for (const path of routes) {
  test(path, async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await preparePage(page, path.startsWith('/admin') && path !== '/admin/login');
    await page.goto(path);
    await expect(page).toHaveURL(new URL(redirects[path] ?? path, baseURL).href);
    await expect(page.locator('router-outlet + *').last()).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) {
        window.scrollTo({ top: y, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
      await Promise.all(Array.from(document.images, (img) => img.decode().catch(() => {})));
      await document.fonts.ready;
    });
    await expect(page).toHaveScreenshot((path.slice(1) || 'home').replaceAll('/', '--') + '.png', {
      fullPage: true,
      animations: 'disabled',
    });
    expect(errors).toEqual([]);
  });
}

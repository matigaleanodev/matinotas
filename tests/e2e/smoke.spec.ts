import { expect, test } from '@playwright/test';

test('the static baseline loads its styles, shield and motion script', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      errors.push(message.text());
    }
  });

  await page.setViewportSize({ width: 600, height: 75 });
  const response = await page.goto('/');
  expect(response?.ok()).toBe(true);
  const heading = page.getByRole('heading', { name: 'Matinotas', level: 1 });
  await expect(heading).toBeVisible();
  await expect(heading).toHaveCSS('color', 'rgb(119, 36, 59)');
  await expect(page.getByText('Base técnica')).toHaveCSS('background-color', 'rgb(234, 201, 93)');

  const shield = page.locator('[data-motion-check]');
  await expect
    .poll(() => shield.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await expect(shield).not.toBeInViewport();
  await expect(shield).toHaveAttribute('data-motion-check', '');
  await shield.scrollIntoViewIfNeeded();
  await expect(shield).toHaveAttribute('data-motion-check', 'complete');
  expect(errors).toEqual([]);
});

test('the baseline remains visible with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Matinotas' })).toBeVisible();
  const shield = page.locator('[data-motion-check]');
  await expect(shield).toBeVisible();
  await expect(shield).toHaveAttribute('data-motion-check', 'reduced');
  await expect(shield).toHaveCSS('transform', 'none');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the static baseline remains readable', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Matinotas' })).toBeVisible();
    await expect(page.getByText('Base técnica')).toBeVisible();
    await expect(page.locator('[data-motion-check]')).toBeVisible();
  });
});

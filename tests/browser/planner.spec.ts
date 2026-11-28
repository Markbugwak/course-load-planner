import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/courses');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('enroll and drop update the study load', async ({ page }) => {
  await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
  await expect(page.getByText('1 course', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Drop course CPEPE361/ }).click();
  await expect(page.getByText('0 / 18 units')).toBeVisible();
});

test('overlapping courses are flagged in the planner', async ({ page }) => {
  await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
  await page.getByRole('button', { name: /Enroll in course CPE363/ }).click();
  await expect(page.getByText('1 clash', { exact: true })).toBeVisible();
  await expect(page.locator('.week-block[data-clash="true"]')).toHaveCount(4);
});

test('search filters the course catalog and can be cleared', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await search.fill('ES085');
  await expect(page.locator('.course-card')).toHaveCount(1);
  await expect(page.locator('.course-code').filter({ hasText: 'ES085' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('.course-card')).toHaveCount(4);
});

test('selection persists across reloads', async ({ page }) => {
  await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
  await page.reload();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
  await expect(page.getByRole('button', { name: /Drop course CPEPE361/ })).toBeVisible();
});

test('clear load can be undone', async ({ page }) => {
  await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(page.getByText('0 / 18 units')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
});

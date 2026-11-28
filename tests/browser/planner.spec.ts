import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/courses');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('enroll and drop update the study load', async ({ page }) => {
  const enroll = page.getByRole('button', { name: /Enroll in course CPEPE361/ });
  await expect(enroll).toHaveAttribute('aria-pressed', 'false');
  await enroll.click();
  const drop = page.getByRole('button', { name: /Drop course CPEPE361/ });
  await expect(drop).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('3 / 18 units')).toBeVisible();
  await expect(page.getByText('1 course', { exact: true })).toBeVisible();
  await drop.click();
  await expect(page.getByRole('button', { name: /Enroll in course CPEPE361/ })).toHaveAttribute('aria-pressed', 'false');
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

test('keyboard shortcuts focus search and Escape clears it', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await page.locator('main').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('/');
  await expect(search).toBeFocused();

  await search.fill('ES085');
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('');
  await expect(page.locator('.course-card')).toHaveCount(4);

  await page.locator('main').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
});

test('search shortcuts do not steal focus from interactive controls', async ({ page }) => {
  const day = page.getByRole('combobox', { name: 'Filter courses by day' });
  await day.focus();
  await page.keyboard.press('/');
  await expect(day).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(day).toBeFocused();

  const sort = page.getByRole('combobox', { name: 'Sort courses' });
  await sort.focus();
  await page.keyboard.press('/');
  await expect(sort).toBeFocused();

  const enroll = page.getByRole('button', { name: /Enroll in course CPEPE361/ });
  await enroll.focus();
  await page.keyboard.press('/');
  await expect(enroll).toBeFocused();
});

test('day filter and sort controls are accessible and functional', async ({ page }) => {
  const day = page.getByRole('combobox', { name: 'Filter courses by day' });
  await day.selectOption('Thu');
  await expect(page.locator('.course-card')).toHaveCount(2);
  await day.selectOption('any');
  const sort = page.getByRole('combobox', { name: 'Sort courses' });
  await sort.selectOption('title');
  const titles = await page.locator('.course-title').allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
});

test('empty enrolled view provides reset recovery', async ({ page }) => {
  await page.getByRole('button', { name: /In my load/ }).click();
  await expect(page.getByText('Your load is empty.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.course-card')).toHaveCount(4);
});

test('study load changes are announced to assistive technology', async ({ page }) => {
  const announcement = page.getByRole('status').filter({ hasText: 'Study load updated:' });
  await expect(announcement).toContainText('Study load updated: 0 courses, 0 units. No schedule clashes.');

  await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
  await expect(announcement).toContainText('Study load updated: 1 course, 3 units. No schedule clashes.');

  await page.getByRole('button', { name: /Enroll in course CPE363/ }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');
  await expect(announcement).toContainText('1 schedule clash detected.');

  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(announcement).toContainText('0 courses, 0 units. No schedule clashes.');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');
  await expect(announcement).toContainText('1 schedule clash detected.');
});


test('responsive layouts stay usable without horizontal page overflow', async ({ page }) => {
  const viewports = [
    { width: 320, height: 740, layout: 'agenda' },
    { width: 375, height: 812, layout: 'agenda' },
    { width: 768, height: 1024, layout: 'agenda' },
    { width: 1024, height: 900, layout: 'agenda' },
    { width: 1280, height: 900, layout: 'timeline' },
  ] as const;

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/courses');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Available courses' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Enroll in course CPEPE361/ })).toBeVisible();

    const dimensions = await page.evaluate(() => {
      const viewport = document.documentElement.clientWidth;
      const offenders = [...document.querySelectorAll<HTMLElement>('body *')]
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className : '',
            text: (element.innerText || '').replace(/\\s+/g, ' ').slice(0, 70),
            left: Math.round(rect.left * 10) / 10,
            right: Math.round(rect.right * 10) / 10,
            width: Math.round(rect.width * 10) / 10,
          };
        })
        .filter((element) => element.right > viewport + 1 || element.left < -1)
        .sort((a, b) => b.right - a.right)
        .slice(0, 12);
      return {
        viewport,
        content: document.documentElement.scrollWidth,
        offenders,
      };
    });
    expect(
      dimensions.content,
      `Unexpected horizontal overflow at ${viewport.width}px viewport width. Offending elements: ${JSON.stringify(dimensions.offenders)}`,
    ).toBeLessThanOrEqual(dimensions.viewport);

    await page.getByRole('button', { name: /Enroll in course CPEPE361/ }).click();
    await expect(page.locator('.week-block')).toHaveCount(1);
    if (viewport.layout === 'agenda') {
      await expect(page.locator('.week-grid')).toHaveCSS('display', 'block');
      await expect(page.locator('.week-block')).toHaveCSS('position', 'static');
    } else {
      await expect(page.locator('.week-grid')).toHaveCSS('display', 'grid');
      await expect(page.locator('.week-block')).toHaveCSS('position', 'absolute');
    }
  }
});

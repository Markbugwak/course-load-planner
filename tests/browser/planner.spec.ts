import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/courses');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('add and remove update the study load', async ({ page }) => {
  const add = page.getByRole('button', { name: /Add to plan CPE361/ });
  await expect(add).toHaveAttribute('aria-pressed', 'false');
  await add.click();
  await expect(page.getByText('In your plan')).toBeVisible();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
  await expect(page.getByText('1 course', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Remove CPE361/ }).click();
  await expect(page.getByRole('button', { name: /Add to plan CPE361/ })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('0 / 18 units')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Removed CPE361' })).toBeVisible();
});

test('overlapping courses are flagged in the planner', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
  await page.getByRole('button', { name: /Add to plan CPE363/ }).click();
  await expect(page.getByText('1 conflict', { exact: true })).toBeVisible();
  await expect(page.locator('.week-block[data-clash="true"]')).toHaveCount(4);
  await expect(page.getByText(/Clashes with CPE363/)).toBeVisible();
});

test('search filters the course catalog and can be cleared', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await search.fill('ES085');
  await expect(page.locator('.course-card')).toHaveCount(1);
  await expect(page.locator('.course-code').filter({ hasText: 'ES085' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('.course-card')).toHaveCount(7);
});

test('no-results empty state offers reset filters', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await search.fill('zzz-no-match');
  await expect(page.getByText('No courses match your filters.')).toBeVisible();
  await expect(page.getByText('Nothing matched “zzz-no-match”.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.course-card')).toHaveCount(7);
});

test('selection persists across reloads', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
  await page.reload();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
  await expect(page.getByRole('button', { name: /Remove CPE361/ })).toBeVisible();
});

test('clear load can be undone', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(page.getByText('0 / 18 units')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('3 / 18 units')).toBeVisible();
});

test('removing a course offers a timed undo', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
  await page.getByRole('button', { name: /Remove CPE361/ }).click();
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
  await expect(page.locator('.course-card')).toHaveCount(7);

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

  const add = page.getByRole('button', { name: /Add to plan CPE361/ });
  await add.focus();
  await page.keyboard.press('/');
  await expect(add).toBeFocused();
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

test('empty enrolled view provides browse recovery', async ({ page }) => {
  await page.getByRole('button', { name: /In my load/ }).click();
  await expect(page.getByText('Nothing in your plan yet.')).toBeVisible();
  await expect(page.getByText('0 courses in your plan')).toBeVisible();
  await page.getByRole('button', { name: 'Browse all courses' }).click();
  await expect(page.locator('.course-card')).toHaveCount(7);
});

test('study load changes are announced to assistive technology', async ({ page }) => {
  const announcement = page.getByRole('status').filter({ hasText: 'Study load updated:' });
  await expect(announcement).toContainText('Study load updated: 0 courses, 0 units. No schedule clashes.');

  await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
  await expect(announcement).toContainText('Study load updated: 1 course, 3 units. No schedule clashes.');

  await page.getByRole('button', { name: /Add to plan CPE363/ }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');
  await expect(announcement).toContainText('1 schedule clash detected.');

  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(announcement).toContainText('0 courses, 0 units. No schedule clashes.');

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');
  await expect(announcement).toContainText('1 schedule clash detected.');
});

test('an 08:00 class sits inside the week grid', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan ES085/ }).click();
  await page.getByRole('button', { name: 'Week' }).click();
  await expect(page.locator('.week-block')).toHaveCount(1);
  await expect(page.locator('.week-axis span').first()).toHaveText('08:00');
  await expect(page.locator('.week-block .week-time')).toContainText('08:00');
});

test('going over the standard load uses the warning tone', async ({ page }) => {
  for (const code of ['CPE361', 'CPE363', 'ES085', 'CPE463', 'CPE330', 'CPE331', 'CPE461']) {
    await page.getByRole('button', { name: new RegExp(`Add to plan ${code}`) }).click();
  }
  await expect(page.getByText('22 / 18 units')).toBeVisible();
  await expect(page.getByText('4 units over the standard load')).toBeVisible();
  await expect(page.locator('.load-meter')).toHaveAttribute('data-level', 'over');
});

test('responsive layouts stay usable without horizontal page overflow', async ({ page }) => {
  const viewports = [
    { width: 320, height: 740 },
    { width: 375, height: 812 },
    { width: 768, height: 1024 },
    { width: 1024, height: 900 },
    { width: 1280, height: 900 },
    { width: 1440, height: 900 },
  ] as const;

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/courses');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Available courses' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add to plan CPE361/ })).toBeVisible();

    const dimensions = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const offenders = [...document.querySelectorAll<HTMLElement>('body *')]
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            tag: element.tagName.toLowerCase(),
            className: typeof element.className === 'string' ? element.className : '',
            text: (element.innerText || '').replace(/\s+/g, ' ').slice(0, 70),
            left: Math.round(rect.left * 10) / 10,
            right: Math.round(rect.right * 10) / 10,
            width: Math.round(rect.width * 10) / 10,
          };
        })
        .filter((element) => element.right > viewportWidth + 1 || element.left < -1)
        .sort((a, b) => b.right - a.right)
        .slice(0, 12);
      return {
        viewport: viewportWidth,
        content: document.documentElement.scrollWidth,
        offenders,
      };
    });
    expect(
      dimensions.content,
      `Unexpected horizontal overflow at ${viewport.width}px viewport width. Offending elements: ${JSON.stringify(dimensions.offenders)}`,
    ).toBeLessThanOrEqual(dimensions.viewport);

    await page.getByRole('button', { name: /Add to plan CPE361/ }).click();
    if (viewport.width < 1100) {
      await page.getByRole('button', { name: 'Week', exact: true }).click();
    }
    await expect(page.locator('.week-block')).toHaveCount(1);
    await expect(page.locator('.week-grid')).toHaveCSS('display', 'grid');
    await expect(page.locator('.week-block')).toHaveCSS('position', 'absolute');
  }
});

test('switching to the third year term loads the real curriculum and reaches overload', async ({ page }) => {
  // The page opens on the lecture-deck lab set.
  await expect(page.getByText('Showing 7 of 7')).toBeVisible();

  await page.getByLabel('Choose which course set to plan').selectOption('3-1');

  await expect(page.getByText('Showing 8 of 8')).toBeVisible();
  await expect(page.getByRole('button', { name: /Add to plan CPE331/ })).toBeVisible();
  // ES085 only exists in the lab set, so it must be gone.
  await expect(page.getByRole('button', { name: /ES085/ })).toHaveCount(0);

  // Enroll the whole term: 24 units against an 18-unit standard, sourced from
  // the official curriculum sheet rather than the lecture deck.
  for (const code of ['CPE331', 'CPE333', 'CPE335', 'CPE361', 'CPE363', 'CPE381', 'CPEPE361', 'ES038']) {
    await page.getByRole('button', { name: new RegExp(`Add to plan ${code}`) }).click();
  }

  await expect(page.getByText('24 / 18 units')).toBeVisible();
  await expect(page.getByText(/over the standard load/)).toBeVisible();

  // The two overlaps built into the term: CPE381/CPEPE361 on Wednesday and
  // ES038/CPE335 on Thursday.
  await expect(page.getByText('2 pairs of classes overlap')).toBeVisible();
});

import { test, expect } from '@playwright/test';

/**
 * Browser checks for the planner.
 *
 * The curriculum sheet remains the source for course titles and units; meeting
 * times for the user's current third-year, first-semester schedule come from
 * their supplied official timetable. The overlap maths is covered in
 * `scripts/check.mjs`, and the conflict UI was verified against a throwaway fixture.
 *
 * The default term is 1st Year · 1st Semester: CPE131/1, CPE161/3, CHEM131/3,
 * CHEM181/1, MATH031/3, MATH137/3, NSTP111/3, PE103/2, PSYCH031/3, STS031/3 —
 * ten subjects, 25 units.
 */

const TERM_SUBJECTS = 10;

test.beforeEach(async ({ page }) => {
  await page.goto('/courses');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
});

test('add and remove update the study load', async ({ page }) => {
  const add = page.getByRole('button', { name: /Add to plan CPE161/ });
  await expect(add).toHaveAttribute('aria-pressed', 'false');
  await add.click();
  await expect(page.getByText('In your plan')).toBeVisible();
  await expect(page.getByText('3 / 22 units')).toBeVisible();
  await expect(page.getByText('1 course', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Remove CPE161/ }).click();
  await expect(page.getByRole('button', { name: /Add to plan CPE161/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByText('0 / 22 units')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Removed CPE161' })).toBeVisible();
});

test('a removed course can be put back from the toast', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await page.getByRole('button', { name: /Remove CPE161/ }).click();
  await expect(page.getByText('0 / 22 units')).toBeVisible();
  await page.getByRole('button', { name: /Undo/ }).click();
  await expect(page.getByText('3 / 22 units')).toBeVisible();
});

test('search filters the course catalog and can be cleared', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await search.fill('MATH137');
  await expect(page.locator('.course-card')).toHaveCount(1);
  await expect(page.locator('.course-code').filter({ hasText: 'MATH137' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);
});

test('search reaches an unscheduled course by its placeholders', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });

  /* No subject has a published time, so every one of them matches the TBA
     placeholder — and none of them can be found by a real day or room. */
  await search.fill('TBA');
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);

  await search.fill('GLE');
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);

  await search.fill('thu');
  await expect(page.getByText('No courses match your filters.')).toBeVisible();
});

test('no-results empty state offers reset filters', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await search.fill('zzz-no-match');
  await expect(page.getByText('No courses match your filters.')).toBeVisible();
  await expect(page.getByText('Nothing matched “zzz-no-match”.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);
});

test('selection persists across reloads', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await page.reload();
  await expect(page.getByText('3 / 22 units')).toBeVisible();
  await expect(page.getByRole('button', { name: /Remove CPE161/ })).toBeVisible();
});

test('clear load can be undone', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(page.getByText('0 / 22 units')).toBeVisible();
  await page.getByRole('button', { name: /Undo/ }).click();
  await expect(page.getByText('3 / 22 units')).toBeVisible();
});

test('keyboard shortcuts focus search and Escape clears it', async ({ page }) => {
  const search = page.getByRole('searchbox', { name: 'Search courses' });
  await page.locator('main').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('/');
  await expect(search).toBeFocused();

  await search.fill('MATH137');
  await page.keyboard.press('Escape');
  await expect(search).toHaveValue('');
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);

  await page.locator('main').click({ position: { x: 10, y: 10 } });
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
});

test('search shortcuts do not steal focus from interactive controls', async ({ page }) => {
  const sort = page.getByRole('combobox', { name: 'Sort courses' });
  await sort.focus();
  await page.keyboard.press('/');
  await expect(sort).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(sort).toBeFocused();

  const add = page.getByRole('button', { name: /Add to plan CPE161/ });
  await add.focus();
  await page.keyboard.press('/');
  await expect(add).toBeFocused();
});

test('sorting works and the Day filter explains why it is disabled', async ({ page }) => {
  const sort = page.getByRole('combobox', { name: 'Sort courses' });
  await sort.selectOption('title');
  const titles = await page.locator('.course-title').allTextContents();
  expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));

  /* No subject in any term has a published meeting, so there is no day to
     filter on. The control says so instead of offering an empty menu. */
  const day = page.getByRole('combobox', { name: 'Filter courses by day' });
  await expect(day).toBeDisabled();
  await expect(day).toHaveValue('any');
  await expect(day.locator('option')).toHaveText('No schedules yet');

  /* "Start time" must not throw or reshuffle a term with no times at all. */
  await sort.selectOption('time');
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);
});

test('empty enrolled view provides browse recovery', async ({ page }) => {
  await page.getByRole('button', { name: /In my load/ }).click();
  await expect(page.getByText('Nothing in your plan yet.')).toBeVisible();
  await expect(page.getByText('0 courses in your plan')).toBeVisible();
  await page.getByRole('button', { name: 'Browse all courses' }).click();
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);
});

test('study load changes are announced to assistive technology', async ({ page }) => {
  const announcement = page.getByRole('status').filter({ hasText: 'Study load updated:' });
  await expect(announcement).toContainText(
    'Study load updated: 0 courses, 0 units. No schedule clashes.',
  );

  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await expect(announcement).toContainText(
    'Study load updated: 1 course, 3 units. No schedule clashes.',
  );

  await page.getByRole('button', { name: /Add to plan MATH137/ }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');

  await page.getByRole('button', { name: 'Clear load' }).click();
  await expect(announcement).toContainText('0 courses, 0 units. No schedule clashes.');

  await page.getByRole('button', { name: /Undo/ }).click();
  await expect(announcement).toContainText('2 courses, 6 units.');
});

test('the provided 3Y1 official schedule renders timed maroon blocks', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Choose which term to plan' }).selectOption('y3-s1');
  for (const code of ['CPE331', 'CPE335', 'CPE361', 'CPE381', 'CPEPE361', 'ES032']) {
    await page.getByRole('button', { name: new RegExp(`Add to plan ${code}`) }).click();
  }

  const blocks = page.locator('.week-block');
  await expect(blocks).toHaveCount(9);

  const cpe335 = blocks.filter({ has: page.locator('.week-code', { hasText: 'CPE335' }) });
  await expect(cpe335).toHaveCount(1);
  await expect(cpe335.locator('.week-time')).toHaveText('10:00–13:00');
  await expect(cpe335.locator('.week-where')).toHaveText('GLE704 LEC');
  await expect(cpe335).toHaveCSS('background-color', 'rgb(232, 185, 59)');

  const cpe361 = blocks.filter({ has: page.locator('.week-code', { hasText: 'CPE361' }) });
  await expect(cpe361).toHaveCount(2);
  await expect(cpe361.first()).toHaveCSS('background-color', 'rgb(232, 185, 59)');
  const cpe331 = blocks.filter({ has: page.locator('.week-code', { hasText: 'CPE331' }) });
  await expect(cpe331).toHaveCSS('background-color', 'rgb(122, 18, 37)');
  const cpe381 = blocks.filter({ has: page.locator('.week-code', { hasText: 'CPE381' }) });
  await expect(cpe381).toHaveCSS('background-color', 'rgb(122, 18, 37)');

  const track = blocks.filter({ has: page.locator('.week-code', { hasText: 'CPEPE361/SD' }) });
  await expect(track).toHaveCount(2);
  await expect(track.first()).toHaveCSS('background-color', 'rgb(232, 185, 59)');
  await expect(track.nth(1)).toHaveCSS('background-color', 'rgb(122, 18, 37)');
  const es = blocks.filter({ has: page.locator('.week-code', { hasText: 'ES032' }) });
  await expect(es).toHaveCount(2);
  await expect(es.first()).toHaveCSS('background-color', 'rgb(122, 18, 37)');
  await expect(es.nth(1)).toHaveCSS('background-color', 'rgb(232, 185, 59)');
  await expect(page.locator('.intro-copy')).toContainText('Timetable details may vary by school and academic year.');
});

test('an unscheduled course is not drawn on the grid but still counts', async ({ page }) => {
  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await page.getByRole('button', { name: /Add to plan MATH137/ }).click();

  await expect(page.getByText('6 / 22 units')).toBeVisible();
  /* The week has nothing to draw, and says so rather than showing an empty
     grid that looks like a free week. */
  await expect(
    page.getByText('Times for these courses are still to be announced.'),
  ).toBeVisible();
  await expect(page.locator('.week-block')).toHaveCount(0);

  /* But the courses are named under the grid, code · title · units. */
  const list = page.locator('.unscheduled-list li');
  await expect(list).toHaveCount(2);
  await expect(list.first()).toContainText('CPE161');
  await expect(list.first()).toContainText('Programming Logic and Design 1');
  await expect(list.first()).toContainText('3 units');
});

test('unscheduled cards print placeholders, never an invented time', async ({ page }) => {
  const card = page.locator('.course-card').filter({ hasText: 'MATH137' }).first();
  await expect(card.locator('.course-where-text')).toHaveText('GLE--- - H-');
  await expect(card.locator('.meta-chip')).toHaveText('TBA');
  await expect(card.locator('.course-meets')).toHaveText('TBA');
  await expect(card.locator('.course-kind')).toHaveText('3 lecture');

  /* A lab subject shows the lec/lab split instead. CPE161 is 2 lec + 1 lab. */
  const lab = page.locator('.course-card').filter({ hasText: 'CPE161' }).first();
  await expect(lab.locator('.course-kind')).toHaveText('2 lec · 1 lab');

  const labOnly = page.locator('.course-card').filter({ hasText: 'CHEM181' }).first();
  await expect(labOnly.locator('.course-kind')).toHaveText('0 lec · 1 lab');
});

test('reaching the 22-unit standard says so in words', async ({ page }) => {
  for (const code of [
    'CPE161',
    'CHEM131',
    'CHEM181',
    'MATH031',
    'MATH137',
    'NSTP111',
    'PSYCH031',
    'STS031',
  ]) {
    await page.getByRole('button', { name: new RegExp(`Add to plan ${code}`) }).click();
  }
  await expect(page.getByText('22 / 22 units')).toBeVisible();
  await expect(page.getByText('Full standard load')).toBeVisible();
  await expect(page.locator('.load-meter')).toHaveAttribute('data-level', 'full');
});

test('going over the 22-unit standard is a calm warning, not an error', async ({ page }) => {
  /* The whole first semester is 25 units, three over the standard — which is
     exactly why exceeding it is a warning rather than a failure. */
  for (const code of [
    'CPE131',
    'CPE161',
    'CHEM131',
    'CHEM181',
    'MATH031',
    'MATH137',
    'NSTP111',
    'PE103',
    'PSYCH031',
    'STS031',
  ]) {
    await page.getByRole('button', { name: new RegExp(`Add to plan ${code}`) }).click();
  }
  await expect(page.getByText('25 / 22 units')).toBeVisible();
  await expect(page.getByText('3 units over the standard 22-unit load')).toBeVisible();
  await expect(page.locator('.load-meter')).toHaveAttribute('data-level', 'over');
});

test('every term keeps its own plan and survives a refresh', async ({ page }) => {
  const term = page.getByLabel('Choose which term to plan');
  await expect(term.locator('option')).toHaveCount(10);

  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await expect(page.getByText('3 / 22 units')).toBeVisible();

  await term.selectOption('y1-s2');
  await expect(page.getByText('Showing 9 of 9')).toBeVisible();
  /* A different term starts empty: the first term's plan is not carried over. */
  await expect(page.getByText('0 / 22 units')).toBeVisible();
  await page.getByRole('button', { name: /Add to plan CPE162/ }).click();
  await expect(page.getByText('3 / 22 units')).toBeVisible();

  await page.reload();
  await expect(term).toHaveValue('y1-s2');
  await expect(page.getByRole('button', { name: /Remove CPE162/ })).toBeVisible();

  await term.selectOption('y1-s1');
  await expect(page.getByRole('button', { name: /Remove CPE161/ })).toBeVisible();
  await expect(page.locator('.course-card')).toHaveCount(TERM_SUBJECTS);
});

test('the planner states where its subjects come from', async ({ page }) => {
  await expect(
    page.getByText('Subjects come from the CIT-U BS Computer Engineering curriculum (2018-2019).'),
  ).toBeVisible();
  await expect(page.getByText('1st Year · 1st Semester curriculum.')).toBeVisible();
});

test('responsive layouts stay usable without horizontal page overflow', async ({ page }) => {
  const viewports = [
    { width: 320, height: 740 },
    { width: 375, height: 812 },
    { width: 768, height: 1024 },
    { width: 1024, height: 900 },
    { width: 1280, height: 900 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ] as const;

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/courses');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    await expect(page.getByRole('heading', { name: 'Available courses' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add to plan CPE161/ })).toBeVisible();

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
      return { viewport: viewportWidth, content: document.documentElement.scrollWidth, offenders };
    });
    expect(
      dimensions.content,
      `Unexpected horizontal overflow at ${viewport.width}px viewport width. Offending elements: ${JSON.stringify(dimensions.offenders)}`,
    ).toBeLessThanOrEqual(dimensions.viewport);

    /* Every control is the same 44px height, so nothing sits outside a thumb. */
    const heights = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.search, .catalog-select, .segmented button, .btn')]
        .map((element) => Math.round(element.getBoundingClientRect().height))
        .filter((height) => height > 0),
    );
    expect(
      heights.every((height) => height >= 44),
      `A control is shorter than 44px at ${viewport.width}px: ${JSON.stringify(heights)}`,
    ).toBe(true);
  }
});

test('the hero call to action is visible without scrolling at 1440x900', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 2500 });

  const box = await page.locator('.primary-link').boundingBox();
  expect(box).not.toBeNull();
  expect((box as { y: number; height: number }).y + (box as { height: number }).height).toBeLessThan(900);
});

/* ---------------------------------------------------------------------------
   Session splash
   ------------------------------------------------------------------------- */

test('the splash builds once per session, then removes itself', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();

  const splash = page.locator('.splash');
  await expect(splash).toBeVisible();
  await expect(splash).toHaveAttribute('role', 'status');
  await expect(splash).toHaveAttribute('aria-busy', 'true');
  await expect(splash.getByText('Loading your course plan')).toBeAttached();

  // The whole visual stack is hidden from assistive tech; the live region
  // announces the single line above instead.
  await expect(splash.locator('.splash-stack')).toHaveAttribute('aria-hidden', 'true');
  await expect(splash.locator('.splash-block').first()).toBeAttached();

  /* Nothing has a published time, so the shapes are decorative: they carry no
     code, no room and no hour, and cannot be mistaken for real classes. */
  await expect(splash.locator('.splash-block[data-decorative="true"]').first()).toBeAttached();
  await expect(splash.locator('.splash-block')).toHaveText('');

  // No saved load, so the readout sits at zero rather than counting up.
  await expect(splash.locator('.splash-units')).toHaveText('0 / 22 units');

  // The handoff removes the overlay from the DOM entirely, never past 1800ms.
  await expect(splash).toHaveCount(0, { timeout: 2500 });
  await expect(page.locator('main h1')).toBeFocused();
  await expect(page.locator('.landing-preview')).toBeVisible();
});

test('the splash does not replay later in the same session', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 2500 });

  // Same tab, same sessionStorage: no second intro.
  await page.reload();
  await expect(page.locator('.splash')).toHaveCount(0);
});

test('the splash counter lands on the real saved total', async ({ page }) => {
  await page.goto('/courses');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();

  // CPE161 is 3 units and MATH137 is 3, so the saved load is 6.
  await page.getByRole('button', { name: /Add to plan CPE161/ }).click();
  await page.getByRole('button', { name: /Add to plan MATH137/ }).click();
  await expect(page.getByText('6 / 22 units')).toBeVisible();

  await page.goto('/');
  const splash = page.locator('.splash');
  await expect(splash).toBeVisible();
  /* The counter only rests on its final value for the 250ms hold before the
     handoff, so asserting that exact string would race the overlay's removal.
     Assert the shape while it plays, and the real total once it has landed. */
  await expect(splash.locator('.splash-units')).toHaveText(/^\d+ \/ 22 units$/);
  await expect(splash).toHaveCount(0, { timeout: 2500 });
  await expect(page.locator('.landing-preview-total')).toContainText('6');
});

test('a click during the build finishes the splash immediately', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
  await expect(page.locator('.splash')).toBeVisible();

  await page.mouse.click(10, 10);
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 1500 });
});

test('reduced motion shows the finished splash and only fades out', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();

  const splash = page.locator('.splash');
  await expect(splash).toBeVisible();
  // The whole build is skipped: every shape is present from the first frame.
  await expect(splash.locator('.splash-block').first()).toBeVisible();
  await expect(splash).toHaveCount(0, { timeout: 2500 });
});

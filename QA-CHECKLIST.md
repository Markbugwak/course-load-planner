# Release QA Checklist

Use this checklist before presenting or releasing the Course Load Planner. Automated CI verifies typechecking, logic checks, the production build, HTTP smoke checks, and Playwright browser interaction tests.

## Release gate
- [ ] GitHub Actions **Quality gate** passes on the release commit.
- [ ] Confirm the latest `main` commit is the one being presented/deployed.
- [ ] Confirm the README data disclaimer is visible and accurate.
- [ ] Verify the deployed URL opens and routes correctly.

## Desktop (Chrome/Edge)
- [ ] Landing page and course-planner route load without console errors.
- [ ] Add and remove each course; summary count and unit total update correctly.
- [ ] Switch through all ten terms; each keeps its own plan and unit total, and both survive a refresh.
- [ ] Add a scheduled and an unscheduled course; neither throws, and the unscheduled one still counts units.
- [ ] Overlapping courses agree across all four surfaces: the card line, the load-bar badge, the hatched week blocks and the "Would clash" preview.
- [ ] Back-to-back classes are not incorrectly marked as clashes.
- [ ] Search by code, title and `TBA`/`GLE`; Clear filters restores results.
- [ ] Day filter is disabled with "No schedules yet" while no subject has a published time; "Start time" sort puts unscheduled last.
- [ ] Toggle All courses / In my load; empty states provide useful next steps.
- [ ] Remove one course, press Undo within 5 seconds; the course returns.
- [ ] Clear load, Undo, and Dismiss; verify the restored selection and totals.
- [ ] Refresh and revisit; saved load persists.
- [ ] With no schedules published, the grid reads "Times for these courses are still to be announced." and the planned subjects are listed under it.
- [ ] Add a whole term that exceeds 22 units (1st Year 1st Semester is 25); the bar says "3 units over the standard 22-unit load" in a calm tone.
- [ ] Keyboard-only: skip link, navigation, search, toggles, add/remove, clear/undo; visible focus.
- [ ] No horizontal overflow at 1440px, 1280px, 1024px, 768px, and 375px viewport widths.

## Mobile (at least 375px wide)
- [ ] No horizontal page scrolling or clipped controls. Week grid may scroll internally.
- [ ] Sticky load summary stays on two lines.
- [ ] Courses | Week toggle switches the panel.
- [ ] Course cards, search and segmented control are usable by touch.
- [ ] Keyboard focus and reduced-motion preference are respected.

## Accessibility spot-check
- [ ] Use browser accessibility tree / screen reader to confirm labels and announcements.
- [ ] Confirm selected state is not communicated by color alone.
- [ ] Zoom to 200%; no loss of content or functionality.
- [ ] Contrast-check any newly changed color or component.

## Data / expectations
- [ ] Confirm the 3Y1 timetable entries from the user's official image render as maroon blocks with times below codes; ES032 appears in the planner's 3Y1 term per the user's instruction while `/curriculum` preserves its printed 4Y1 placement.
- [ ] Confirm the standard unit-load setting matches the assignment requirements.

## Performance review
- [ ] Verify search and view toggles do not trigger unnecessary schedule/conflict recomputation (memoized derived state).
- [ ] Run the synthetic 1,000-course search-resilience checks (`npm run check`).
- [ ] Check browser responsiveness with the full 69-subject curriculum before release.
- [ ] Measure real interaction responsiveness in the target browser; automated synthetic checks are not a substitute for profiling.

## Security and repository hygiene
- [ ] No secrets, credentials, or private student data are present in the repository.
- [ ] Review pending Dependabot updates and audit output.
- [ ] Confirm GitHub Actions permissions remain appropriately scoped.

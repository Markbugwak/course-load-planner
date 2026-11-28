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
- [ ] Select overlapping courses (CPE361 + CPE363); conflict details, course cards, and timetable agree.
- [ ] Hover/focus Add to plan on CPE363 while CPE361 is in the plan; "Would clash" preview appears and adding is still allowed.
- [ ] Back-to-back classes are not incorrectly marked as clashes.
- [ ] Search by code, title, section, room, and day; Clear filters restores results.
- [ ] Toggle All courses / In my load; empty states provide useful next steps.
- [ ] Remove one course, press Undo within 5 seconds; the course returns.
- [ ] Clear load, Undo, and Dismiss; verify the restored selection and totals.
- [ ] Refresh and revisit; saved load persists.
- [ ] Add ES085 (08:00); the week grid includes 08:00.
- [ ] Add the full catalog (22 units); bar says "4 units over the standard load".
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
- [ ] Confirm illustrative course offerings, rooms, sections and times are clearly identified as sample data.
- [ ] Confirm the standard unit-load setting matches the assignment requirements.

## Performance review
- [ ] Verify search and view toggles do not trigger unnecessary schedule/conflict recomputation (memoized derived state).
- [ ] Run the synthetic 1,000-course search-resilience checks (`npm run check`).
- [ ] Check browser responsiveness with a larger course catalog before release; this sample dataset is small.
- [ ] Measure real interaction responsiveness in the target browser; automated synthetic checks are not a substitute for profiling.

## Security and repository hygiene
- [ ] No secrets, credentials, or private student data are present in the repository.
- [ ] Review pending Dependabot updates and audit output.
- [ ] Confirm GitHub Actions permissions remain appropriately scoped.

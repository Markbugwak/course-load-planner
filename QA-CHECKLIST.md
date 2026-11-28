# Release QA Checklist

Use this checklist before presenting or releasing the Course Load Planner. Automated CI verifies typechecking, logic checks, the production build, HTTP smoke checks, and Playwright browser interaction tests.

## Release gate
- [ ] GitHub Actions **Quality gate** passes on the release commit.
- [ ] Confirm the latest `main` commit is the one being presented/deployed.
- [ ] Confirm the README data disclaimer is visible and accurate.
- [ ] Verify the deployed URL opens and routes correctly.

## Desktop (Chrome/Edge)
- [ ] Landing page and course-planner route load without console errors.
- [ ] Enroll and drop each course; summary count and unit total update correctly.
- [ ] Select overlapping courses; clash details, course cards, and timetable agree.
- [ ] Back-to-back classes are not incorrectly marked as clashes.
- [ ] Search by code, title, section, room, and day; clear search restores results.
- [ ] Toggle All courses / In my load; empty states provide useful next steps.
- [ ] Clear load, Undo, and Dismiss; verify the restored selection and totals.
- [ ] Refresh and revisit; saved load persists.
- [ ] Keyboard-only: skip link, navigation, search, toggles, enrol/drop, clear/undo; visible focus.
- [ ] No horizontal overflow at 1280px and 1024px viewport widths.

## Mobile (at least 390px wide)
- [ ] No horizontal scrolling or clipped controls.
- [ ] Sticky load summary remains usable.
- [ ] Course cards, search and segmented control are usable by touch.
- [ ] Schedule changes to agenda layout and is readable.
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
- [ ] Run the synthetic 1,000-course search-resilience checks (`npm run check`).\n- [ ] Check browser responsiveness with a larger course catalog before release; this sample dataset is small.\n- [ ] Measure real interaction responsiveness in the target browser; automated synthetic checks are not a substitute for profiling.

## Security and repository hygiene
- [ ] No secrets, credentials, or private student data are present in the repository.
- [ ] Review pending Dependabot updates and audit output.
- [ ] Confirm GitHub Actions permissions remain appropriately scoped.

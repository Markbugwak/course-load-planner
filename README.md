# Course Load Planner

A course planner for CIT–U Computer Engineering students. Pick the courses you plan to take, watch
the unit total against the standard 18-unit load, and see schedule clashes, both on the cards and
in a weekly timetable, before they reach the enrolment form. The load is saved on the device, so a
return visit resumes where you left off.

Built with Next.js 16 (App Router) and React 19. No UI framework, no state library, no CSS
framework: the design language is hand-written CSS and the only dependencies are Next, React and
three self-hosted font packages.

## Data disclaimer

The current course dataset is illustrative, based on a sample set for demonstrating planner features. Sections, rooms, and meeting times are placeholders, not official CIT–U offerings. Confirm current offerings with the university before relying on a plan for enrolment.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm run build && npm start   # production build and server
npm run check                # logic checks (schedule, search, persistence)
npm run typecheck            # tsc --noEmit
npm run test:e2e             # Playwright browser tests
```

`npm run check` (also `npm test`) imports the TypeScript modules directly, which needs Node 22.6
or newer. `package.json` declares this in `engines`. Browser tests require Playwright; in a fresh local checkout, install it with `npm install --no-save @playwright/test`, install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`. The CI workflow installs the runner before executing browser tests.

## What it does

- **Course list.** Each card shows code, title, units, meeting days and time, room and section.
- **Enroll and drop.** Each card toggles independently. Buttons carry the course code in their
  accessible name ("Drop course CPE363"), so a screen reader can tell four identical labels apart.
- **Study load bar.** Sticky summary of courses and units against the 18-unit standard, with a
  meter and a sentence that states where you stand: units left, standard load reached, or units
  over and an overload permit needed. Colour is never the only signal.
- **Clash detection.** Selected courses that share a day and overlap in time are flagged in four
  places: the load bar (a link to the details), a notice that names both classes and the exact
  window they share, the cards, and the weekly timetable. The notice offers a "Drop" button for
  either class. Back-to-back classes are not a clash.
- **Your week.** The selected classes laid out by day and time. Overlapping classes sit side by
  side with a hatch pattern, so the clash is visible without relying on colour. Below 1100px the
  same markup becomes a day-by-day agenda. Saturday appears only when a selected class meets then.
- **Search.** Filters by code, title, section, room or meeting day. Every word must match, spaces
  are ignored (`cpe 363` finds `CPE363`). Press `/` or `Ctrl+K` (Windows/Linux) /
  `Cmd+K` (macOS) to focus search; `Escape` clears it.
- **View toggle.** "All courses" or "In my load", with a live count.
- **Clear load with undo.** Clearing offers an Undo that restores the load, merging with anything
  enrolled since. It stays until dismissed or until you enroll in something new; there is no
  timer to race.
- **Persistence.** Stored in `localStorage` and restored on load. The landing page turns its call
  to action into "Resume your load" with your course and unit counts.

## How it is put together

```
src/
  app/
    layout.tsx          fonts, metadata, theme colour
    page.tsx            landing
    courses/page.tsx    course route: static data, server component
    not-found.tsx       404
    error.tsx           error boundary with a retry
    globals.css         design tokens + all component styles
  components/
    CoursePlanner.tsx   client: search, view filter, undo, wiring
    CourseCard.tsx      client: one course, own enrollment state
    StudyLoadBar.tsx    sticky load summary
    ConflictNotice.tsx  plain-language clash list with Drop actions
    WeekSchedule.tsx    weekly timetable / agenda
    SearchField.tsx     search input, "/", Ctrl/Cmd+K, Escape
    PlannerLink.tsx     landing call to action, aware of a saved load
    Icons.tsx           inline SVG icons
  data/courses.ts       Course type, course data, standard load
  lib/
    schedule.ts         time formatting, overlap, clashes, totals, load status, week layout
    search.ts           query matching
    enrollment.ts       study-load store + localStorage + React binding
  css.d.ts              type declaration for side-effect .css imports
scripts/check.mjs       logic checks
public/favicon.svg      favicon (static file, see the note below)
```

Everything in `src/lib` is plain data in, plain data out, so it is checked without a browser.
Because `scripts/check.mjs` loads those files straight through Node, they never import values
through the `@/` alias (type-only imports are fine, they are erased).

**Why the load lives outside React.** The load bar, every card, the clash notice, the timetable and
the landing page all need the same selection. It is kept in a small module store
(`lib/enrollment.ts`) that components read through `useSyncExternalStore`, so nothing is
prop-drilled and no context tree is needed.

**Why the card still owns a `useState`.** The brief calls for an independent `useState` toggle per
card, so the card owns the state it renders and mirrors it into the store. The store is the record
that survives navigation and refresh; `revision` is how a card learns that "Clear load" or "Undo"
changed everything at once. Card transitions stay off until that first sync has painted, so a saved
course appears enrolled immediately rather than animating in from the wrong state.

**Why writes happen on click, not in an effect.** Persisting from an effect is the classic way to
wipe a saved selection on first paint: the write fires with the initial empty state before the
read lands. Writes are synchronous with the user's action, and reads happen once per session in
`hydrate()`. Storage failures (private mode, quota, corrupt JSON) fall back to an empty load
rather than throwing.

## Design decisions worth knowing

- **Palette and type are the identity.** Warm paper `#f5f5f0`, forest `#174c3d`, mint `#e3eee7`,
  with rust `#8a3f1d` reserved for clashes and overload. DM Sans for text, DM Mono for codes,
  times and figures, Playfair Display italic for emphasis. All tokens are in `:root`.
- **The course code leads the card.** It is the identifier students actually use, so it is the
  largest thing on the card. Labels are sentence case at 13px or larger rather than tiny capitals.
- **Contrast is checked.** Every text/background pair meets WCAG AA (muted text is 5.14:1 on
  paper). Form-control edges use a dedicated token (`--line-control`, 3.2:1 or better) so they meet
  WCAG 1.4.11.
- **State is a shape, not a tint.** Selected cards get a 4px edge and a check mark; clashes swap the
  edge to rust and add a hatch in the timetable.
- **Motion answers actions.** The meter, card state, clash notice and undo toast animate in response
  to what you did. Nothing plays on its own, and `prefers-reduced-motion` is respected.
- **Fonts are self-hosted** through `@fontsource` and imported in `layout.tsx`: no third-party
  request, no render-blocking `@import`.
- **Icons are inline SVG.** Glyphs like `⌕` are missing from many system fonts.
- **The favicon is `public/favicon.svg`, not `app/icon.svg`.** Next's metadata route loader writes
  the absolute file path into a single-quoted string, so a checkout under a path containing an
  apostrophe (`C:\\Mark's Projects\\course-load-planner`) fails to compile. Static files in
  `public/` skip that loader.

## Accessibility

- Heading order is `h1 → h2 → h3`, with no skipped levels. A skip link jumps to the course list.
- The course list is a real list; the timetable is a set of labelled day sections.
- Filter results and load changes are announced through `role="status"` regions. The undo toast is
  one too, and focus moves to its Undo button so keyboard users are not dropped at the top of the
  page when "Clear load" removes its own button.
- The view toggle exposes `aria-pressed`. Native `<button>` and `<a>` elements are used throughout;
  ARIA is added only where HTML has no equivalent.
- Interactive targets are at least 36px high; most are 44px or more. All controls share one
  `:focus-visible` treatment; the search field's ring is drawn on its wrapper so the focused control
  is always visible.
- `prefers-reduced-motion` is respected. The search input is 16px on mobile so iOS does not zoom.
- Light only by design: the palette is paper, not a dark-mode skin.

## Testing

Run the complete quality gate locally, using Node 22.6 or newer:

```bash
npm install
npm run typecheck
npm run check
npm run build
npm run smoke
npm run test:e2e
```

The GitHub Actions **Quality gate** also runs the production smoke and Playwright browser tests. `npm run check` runs 76 logic checks covering time formatting, overlap and back-to-back rules, clash listing, unit totals, load status (empty / under / full / over), week layout and lane assignment, search matching, and the persisted store (hydration, idempotence, persistence on every change, undo merging, corrupt storage).

Browser tests cover enrollment and dropping, clash detection, search, reload persistence, and clear/undo flows. There is no component test runner in the project and no lint configuration; `npm run typecheck` covers types.

## Deployment

The app has no backend, no environment variables and no runtime services. `npm run build` produces
a standard Next.js build that deploys to Vercel with no configuration, or to any Node host with
`npm run build && npm start`.

## Exam requirements

| Requirement | Where |
| --- | --- |
| Four unique course objects | `src/data/courses.ts`: four objects, four ids |
| Rendered with `.map()` and stable keys | `CoursePlanner.tsx`, `key={course.id}` |
| Typed props | `CourseCardProps`, `CoursePlannerProps`; `strict: true` in `tsconfig.json` |
| Client Component | `CourseCard`, `CoursePlanner` are `'use client'` |
| Independent `useState` per card | `CourseCard`: one `useState` per card, no shared boolean |
| Ternary label | `enrolled ? 'Drop course' : 'Enroll in course'` |
| Personal feature | Search (code, title, room, day), plus persistence, unit total, clash detection, weekly view |
| Responsive phone + desktop | Breakpoints at 420 / 760 / 900 / 1100px |

The `.map()` sits in the client component that owns the search filter, not in the server page. A
server-rendered list would be discarded on every keystroke; the course data itself is static and
imported by the server page.

## Troubleshooting

**Module parse failed while compiling `src/app/icon.svg`.** The project path contains an apostrophe
or a quote. Rename the folder, or keep the favicon in `public/` as this repo does.

**Fonts look like a fallback serif/sans.** The `@fontsource` packages were not installed. Run
`npm install`.

**Line endings.** `.gitattributes` normalises text files to LF. If `git status` shows every file as
modified after unzipping on Windows, that is CRLF versus LF, not a content change.

## Data

Course codes and units follow the sample set in the final Next.js lab deck. Section, room and
meeting times are illustrative placeholders, not the real CIT–U offering, but they make the schedule
features demonstrable. The standard load is set to 18 units in `src/data/courses.ts`.

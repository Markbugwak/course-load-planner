# Course Load Planner

A course planner for CIT–U Computer Engineering students. Pick the courses you plan to take, watch
the unit total against the standard 22-unit load, and see schedule clashes, both on the cards and
in a weekly timetable, before they reach the enrolment form. The load is saved on the device, so a
return visit resumes where you left off.

Built with Next.js 16 (App Router) and React 19. No UI framework, no state library, no CSS
framework: the design language is hand-written CSS and the only dependencies are Next, React and
three self-hosted font packages. The palette is the CIT–U one — maroon, gold, black and white —
defined once as design tokens in `src/app/globals.css`.

## Curriculum and data disclaimer

`/curriculum` reproduces the **official** CIT–U BS Computer Engineering
curriculum, AY 2018–2019 (`src/data/curriculum.ts`): 69 subjects across ten
terms, 162 lecture and 31 laboratory units, 193 in total. Every term's total is
asserted against the total printed on the university's curriculum sheet by
`npm run check`, so a transcription slip fails the test run instead of reaching
the page.

The curriculum sheet publishes no official meeting times, rooms or sections,
so the planner does not present a real schedule. To explain how the weekly grid
works, **CPE335 has one illustrative sample slot** transcribed from your
reference image: Wednesday, 10:00–13:00, GLE704 lecture. The card and week view
label it *Example schedule only — not official*. It is a visual placeholder,
not an enrollment recommendation. Every other subject keeps `room: null`,
`section: null` and `meetings: null`, and prints these placeholders:

| Where | Until a schedule exists | Example |
| --- | --- | --- |
| Where | `GLE--- - H-` plus a `TBA` chip | `GLE704 - LEC` (CPE335 demo) |
| Meets | `TBA` | `Wed 10:00-13:00` (CPE335 demo) |
| Week grid | "Times for these courses are still to be announced." | Maroon positioned block, visibly marked as an example |

An unscheduled subject is still a real part of a plan: it can be added, its
units count towards the total, and it is listed under the grid as *Not yet
scheduled*. It is simply not drawn on the timetable and is skipped by clash
detection, because there is no time for it to collide in. Confirm current
offerings and the live timetable with the university before relying on a plan
for enrolment.

There is no second course dataset. `src/data/courses.ts` and its sample catalog
are gone; the planner, curriculum page and tests read the one curriculum file.
`npm run check` pins the official sheet totals, verifies that only the clearly
marked CPE335 demo carries a schedule, and asserts the curriculum codes —
`CPE361` is Logic Circuits and Design and `CPEPE361` is Track Course 1.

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

`npm run build:static` emits a fully static `out/` folder; `npm run build:pages` does the same with
the GitHub Pages `basePath`. `npm run build` stays a normal Next.js build so `next start` and the
smoke tests keep working.

`npm run check` (also `npm test`) imports the TypeScript modules directly, which needs Node 22.6
or newer. `package.json` declares this in `engines`. Browser tests require Playwright; in a fresh local checkout, install it with `npm install --no-save @playwright/test`, install Chromium with `npx playwright install chromium`, then run `npm run test:e2e`. The CI workflow installs the runner before executing browser tests.

## What it does

- **Official curriculum.** `/curriculum` lists all 69 subjects by year and
  semester with lecture and laboratory units, prerequisites and co-requisites,
  per-term totals, and the elective track options.
- **Academic term selector.** A *Term* control lists the ten terms in
  curriculum order — *1st Year · 1st Semester* through *4th Year · 2nd
  Semester*, plus the two summer terms — all driven by the single `TERMS` list
  in `src/data/curriculum.ts`, so the selector can never drift from the
  curriculum. Every term is enabled, because every term has subjects; none of
  them has a published schedule yet, so the *Day* filter is disabled and reads
  "No schedules yet". The choice is saved, so a return visit resumes on the same
  term, and **each term keeps its own plan** under `clp:load:<termId>`. A plan
  saved by an older single-key build is migrated into the open term once and the
  old key deleted. Seven of the ten terms exceed 22 units on their own, which is
  why going over the standard is a calm warning rather than an error.
- **Course list.** Each card shows code, title, units, meeting days and time, room and section.
- **Add and remove.** Each card toggles independently between **Add to plan** and **In your plan**
  with a secondary **Remove**. Units added to the plan show as a plain `+3 units` label. Buttons
  carry the course code in their accessible name ("Remove CPE363"), so a screen reader can tell
  identical visible labels apart.
- **Study load bar.** Sticky summary of courses and units against the 22-unit standard, with a
  visible meter track and a sentence that states where you stand: units left, full standard load,
  or units over. Colour is never the only signal.
- **Clash detection.** Selected courses that share a day and overlap in time are flagged in four
  places: the load bar (a conflict badge), a notice that names both classes and the exact window
  they share, the cards, and the weekly timetable. Hovering or focusing **Add to plan** previews a
  clash without blocking it. Back-to-back classes are not a clash.
- **Your week.** The selected classes laid out by day and time, coloured to match their cards.
  Overlapping classes sit side by side with a hatch pattern. From 1100px up the week is a sticky
  side panel; below that, a Courses / Week toggle and a horizontally scrollable grid with sticky
  day headers. Saturday appears only when a selected class meets then.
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
    ConflictNotice.tsx  plain-language clash list with Remove actions
    WeekSchedule.tsx    weekly timetable
    SearchField.tsx     search input, "/", Ctrl/Cmd+K, Escape
    PlannerLink.tsx     landing call to action, aware of a saved load
    LoadPreview.tsx     landing mini week and unit meter
    LogoMark.tsx        brand mark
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

- **The palette is the CIT–U one.** Maroon `#7a1225` and gold `#e8b93b` on black `#17110e` and
  white, with a deep antique gold `#8a5b00` reserved for clashes and overload — the only gold dark
  enough to read as text on white. Gold is a fill and an accent, never body text on a light
  background. DM Sans for text, DM Mono for codes, times and figures, Playfair Display italic for
  emphasis. All tokens are in `:root`.
- **The course code leads the card.** It is the identifier students actually use, so it is the
  largest thing on the card. Labels are sentence case at 13px or larger rather than tiny capitals.
- **Contrast is checked.** Every text/background pair meets WCAG AA — muted text is 6.07:1 on
  paper, maroon is 10.82:1 on white, the alert gold is 5.87:1. Form-control edges use a dedicated
  token (`--line-control`, 4.69:1 on paper) so they clear the 3:1 floor of WCAG 1.4.11 with room to
  spare. The ratios are recorded in the `:root` comment so a future palette change can be checked
  against them.
- **State is a shape, not a tint.** Selected cards get a 4px gold-to-maroon edge, a check mark and
  an *Active Load* badge; clashes swap the edge to gold and add a hatch in the timetable.
- **Motion is short and has a reason.** Durations stay under 0.35s and each one is tied to
  something that just happened: cards and curriculum terms cascade in as a section arrives, the
  *Active Load* badge pops when you enroll, the clash notice drops in and the clash flag pulses
  once, a gold sheen crosses the enroll button on hover, and the meter picks up a travelling
  highlight only once the standard load is reached or passed. Staggers cap at six items so a long
  list never crawls. `prefers-reduced-motion: reduce` turns every animation and transition off with
  `!important`, and `npm run smoke` asserts that rule is still in the shipped stylesheet.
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

The GitHub Actions **Quality gate** also runs the production smoke and Playwright browser tests. `npm run check` runs 137 logic checks covering time formatting, overlap and back-to-back rules, clash listing, unit totals, load status (empty / under / full / over), week layout and lane assignment, the shared minutes-to-percentage block positioning used by the splash, the hero preview and the week grid, search matching, the persisted store (hydration, idempotence, persistence on every change, undo merging, corrupt storage), the card-slotting invariant the planner relies on, every unit total on the official curriculum sheet, and agreement between the planner's third-year catalog and that sheet. `npm run smoke` adds 25 HTTP checks against a running production server, including that `prefers-reduced-motion` still disables all animation in the shipped stylesheet.

Browser tests cover enrollment and dropping, clash detection, search, reload persistence, and clear/undo flows. There is no component test runner in the project and no lint configuration — the project is on Next 16, which removed `next lint`, and no ESLint or Prettier dependency is declared; `npm run typecheck` covers types.

## Deployment

The app has no backend, no environment variables and no runtime services, so it ships as a static
export.

- **GitHub Pages** — `.github/workflows/deploy.yml` runs on every push to `main`: it installs,
  runs the logic checks, builds with `npm run build:static` using the `basePath` resolved by
  `actions/configure-pages`, and publishes `out/`. Enable it once under
  *Settings → Pages → Build and deployment → Source: GitHub Actions*. The site lands at
  `https://<user>.github.io/course-load-planner/`.
- **Vercel** — `npm run build` with no extra configuration.
- **Any Node host** — `npm run build && npm start`.

Because Pages serves the site from a repository path rather than a domain root, `next.config.ts`
reads `BASE_PATH` and only applies it when it is set, so local development is unaffected.

## Exam requirements

| Requirement | Where |
| --- | --- |
| Four unique course objects | `src/data/curriculum.ts`: the ten terms of the official AY 2018–2019 BS CPE sheet, 69 subjects — far more than four, and every one real |
| Four cards on load | The planner opens on *1st Year · 1st Semester*, whose ten subjects are the only ones mounted; the other 59 are in the page's element list but not rendered |
| Server Component page | `src/app/courses/page.tsx`, no `'use client'` directive |
| Rendered with `.map()` and stable keys | `src/app/courses/page.tsx`, `ALL_COURSES.map(...)`, `key={course.id}` |
| Props passed per card | `code`, `title`, `units` (plus `id`, `lecUnits`, `labUnits`, `room`, `section`, `meetings`, `electiveOptions`, `termId`) |
| Typed props | `CourseCardProps`, `CoursePlannerProps`; `strict: true` in `tsconfig.json` |
| Client Component | `CourseCard` is `'use client'`; the page is not |
| Independent `useState` per card | `CourseCard`: `useState(false)`, one per card, no shared boolean |
| Ternary label | `CourseCard`: `!enrolled ? <button>Add to plan</button> : <button>Remove</button>`, with `In your plan` / `Available` above it |
| Personal feature | Per-term saved plans, search (code, title, room, day, `TBA`), unit total against the 22-unit standard, clash detection, weekly timetable, undo |
| Responsive phone + desktop | Breakpoints at 420 / 760 / 900 / 1100px |
| Deployment | Static export to GitHub Pages via `.github/workflows/deploy.yml` |

The `.map()` runs in the server page, exactly as the lab slide asks. The page hands the resulting
card elements to `CoursePlanner` as `children`; the planner slots them by course id
(`Children.toArray(children)[index]`, because React mangles the keys it returns to `.$c1`) and
decides which to show and in what order as you search, filter and sort. The page owns the data and
the list; the planner owns only the view. `scripts/check.mjs` pins that slotting invariant.

## Troubleshooting

**Module parse failed while compiling `src/app/icon.svg`.** The project path contains an apostrophe
or a quote. Rename the folder, or keep the favicon in `public/` as this repo does.

**Fonts look like a fallback serif/sans.** The `@fontsource` packages were not installed. Run
`npm install`.

**Line endings.** `.gitattributes` normalises text files to LF. If `git status` shows every file as
modified after unzipping on Windows, that is CRLF versus LF, not a content change.

## Data

Course codes, titles and units are the official CIT–U BS Computer Engineering curriculum, AY
2018–2019, transcribed once into `src/data/curriculum.ts`. That sheet does not publish rooms or
meeting times. CPE335 has one user-requested illustrative schedule from the reference image,
explicitly marked as a demo; it must not be treated as official. All other courses print `TBA`,
`GLE---` and `H-` from the same file. The standard load is set to 22 units there too
(`STANDARD_LOAD_UNITS`); every "x / 22 units" figure, the meter fill and the "units left" count
derive from that one constant.

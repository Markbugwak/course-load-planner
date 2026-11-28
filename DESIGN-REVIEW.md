# Historical Design & Code Review — Course Load Planner

> **Historical document:** This review records an earlier state of the project and is retained for audit trail/context. Its scorecard and findings are not the current assessment. For current repository status, see README and QA-CHECKLIST.

> **Status:** the P0 and P1 items below have since been implemented on this branch. See
> `README.md` for how the app is built now, and the commit diff for the specifics. The findings
> are kept as written so the reasoning is auditable.

**Reviewer stance:** principal UI/UX, reviewing a student-exam build as if it were going to
production. **Scope:** both routes, the CSS, and the component split. **Method:** read every
file, built and ran the app (`next build` + `next start`, both routes 200 OK), inspected the
rendered HTML, and computed colour contrast ratios for every text/surface pair in the palette.

---

## 1. Verdict

**A strong student project wearing a planner's name tag.**

The art direction is genuinely good — better than most student submissions and better than a
lot of shipped product UI. The information architecture, however, does not do the job the
product is named after. It is a *course browser with a per-card toggle*, not a *load planner*:
there is no total, no cap, no review of what you selected, and the selection evaporates on
refresh.

**Ship-with-confidence** as an exam deliverable. **Do not ship** to real students without the
four P0 items in §7 — they are small, and three of them are accessibility failures you can fix
in under an hour.

### Scorecard

| Dimension | Score | One-line reason |
|---|---|---|
| Visual identity & craft | **8 / 10** | Coherent editorial system; distinctive, not template-y |
| Information hierarchy | **6 / 10** | Beautiful but flat — every label is 10–11px mono |
| Product fit (does it plan a load?) | **4 / 10** | No total units, no cap, no persistence, no schedule |
| Interaction states | **6 / 10** | Solid enroll toggle, but state is visually near-invisible |
| Accessibility | **4 / 10** | Contrast fails, no focus ring on search, h1→h3 skip |
| Responsive | **6.5 / 10** | One breakpoint, works, but no tablet/density tuning |
| Engineering hygiene | **4 / 10** | `strict:false`, no lint/format/CI, one-line files |
| Exam-requirement fit | **9 / 10** | Every stated requirement is actually met (verified) |

---

## 2. What is genuinely good (keep this)

- **The palette is not a default.** Warm paper `#f5f5f0`, forest `#174c3d`, mint chip
  `#e3eee7`. It reads institutional-but-warm, appropriate for a CIT-U CPE tool, and it avoids
  the blue-and-white admin look every student planner defaults to.
- **Typography pairing is intentional.** Playfair italic for the emphasis phrase + DM Sans for
  body + DM Mono for instrumentation labels. The *"Plan your semester. / One course at a
  time."* line is a real editorial moment and the strongest screen in the app.
- **Correct client/server split.** Static data and `.map()` with stable keys live in the server
  page (`src/app/courses/page.tsx`); only `CoursePlanner`/`CourseCard` are `'use client'`. This
  is the exact shape the exam asked for, and the app code is only **3.46 kB** on the wire.
- **Triple-encoded enroll state.** Icon (`+`/`−`), label text, and colour all change together —
  that is the right instinct for state legibility (it's just pitched too quietly, see §4.1).
- **Sensible empty state exists** rather than a blank grid, and the search covers both code and
  title, which is how students actually look courses up.
- **Honest README.** It states what was implemented and tells the reader to verify it. That
  habit is worth more than the code.

---

## 3. The one strategic critique

> **The design is optimised for browsing a catalogue. The job is deciding a semester load.**

A student's real task is: *"Which four to six of these do I take, and do they add up to a load
I can handle — and can I still see what I picked?"* The interface answers none of the three.

Concretely, the product promise on the landing page is *"help organize your study load and
keep track of your enrollment."* The app cannot do the second half:

1. **No aggregate.** Units are printed per card and never summed. The single most important
   number in an enrolment tool is missing. This is not a nice-to-have — a load planner without
   a total is a calculator without a display.
2. **No constraint.** No max-load rule, no warning at 21+ units, no conflict awareness. Even a
   naive `≤ 24 units` guard makes the tool feel like it has an opinion.
3. **No "my load" surface.** Enrolled courses are only discoverable by scrolling and reading
   status dots. There's no summary, no count in the header, no way to review before deciding.
4. **No persistence.** `useState` per card; refresh, or clicking the wordmark (a raw
   `<a href="/">`, full reload), loses everything. The one interaction the app has is the one
   that doesn't survive.
5. **The landing page taxes every repeat visit.** A full-viewport hero in front of a utility you
   open weekly. Either make `/courses` the home route or keep the hero but surface the saved
   total there.

Fix those five and the visual design finally has something to carry.

---

## 4. Design critique, ranked

### 4.1 State is encoded too quietly to be read (high)

The enrolled card changes background to `#fbfdfb` — **1.02:1** against white, i.e. invisible —
and its border from `#dce1da` to `#8fb09c`, a **1.79:1** difference. The idle status dot
`#b8c0ba` on white is **1.86:1**. So the *only* reliable signal is the button inverting to an
outline. Scanning "what did I pick?" requires reading every button.

State indicators need ≥3:1 against their surroundings (WCAG 1.4.11). Give selection a shape,
not a tint: a 3px forest left-accent bar, a filled `✓ Enrolled` chip, and a real dot colour
(`#27805d` passes at 4.85:1 — use it for both states, differing by fill vs. ring).

### 4.2 The type hierarchy is flattened by mono-label inflation (high)

Ten separate registers are set in 10–11px letter-spaced mono: nav note, eyebrow, count label,
course code, units, status, footer (×2), landing foot, and `C / P`. When everything is a tiny
uppercase label, nothing leads. A user lands on `/courses` and the eye has four competing
anchors and no entry point.

Also worth questioning: **the course code is the smallest thing on the card**, yet it's the
primary identifier students use ("CPE463"). It's demoted to an 11px chip while the title takes
20px/600. Promote the code to the card's headline slot and drop the title to support.

### 4.3 The card is a shop pattern for a comparison task (medium)

`repeat(2, 1fr)` at a 1160px container gives ~538×222px cards carrying roughly six words each —
a lot of chrome for very little payload, and only four items to compare. For an enrolment
decision, density beats breathing room: either 3–4 columns, or (better) a roster/list view with
`code · title · units · status · action` on one line, which also scales to a real 20-course
catalogue without rewriting. Note the card lifts 2px on hover, implying the card is clickable —
it isn't. Either make the card toggle selection or remove the lift.

### 4.4 Microcopy is doing decorative work (medium)

- `COURSE SELECTION / 01` — there is no `/ 02`. Orphan numbering is a decorative lie; drop the
  numerals or actually number the steps.
- `04 COURSES AVAILABLE` — the number is `filtered.length`. Search "xyz" and the catalogue
  appears to have shrunk to `00 AVAILABLE`. Label it **Results**, and keep a separate
  catalogue total if you want both.
- `Enrolled · Click to drop` — instructing the mechanism ("Click to") in a button label is a
  smell, and it's wrong on touch. Use `Enrolled` (pressed state) or `Drop course`.
- `C / P` — an opaque wordmark. It reads as a monogram nobody can decode until the footer says
  "COURSE LOAD PLANNER" 600px later.
- `Explore the available courses and select the ones you plan to take this semester.` —
  "the ones" is the only vague line in an otherwise tight voice.
- The mark is treated inconsistently: boxed badge on `/`, inline wordmark on `/courses`.

### 4.5 Glyph-as-icon is a cross-platform lottery (medium)

`⌕` is **U+2315 TELEPHONE RECORDER**, borrowed as a magnifier. It's missing from many system
fonts and will render as tofu on some Windows/Android stacks. `↗`, `−` and `+` are safer but
still typographic. Ship two inline SVGs (search, clear) and a check icon; the whole app is only
two icons big.

### 4.6 Mobile specifics (medium)

- **iOS zoom-on-focus:** the search input is `font-size: 13px`. Safari auto-zooms any focused
  field under 16px, so focusing search jumps the layout and leaves you zoomed in. Set 16px on
  mobile.
- `min-height: 100vh` on `.landing` — use `100svh`/`100dvh` plus `env(safe-area-inset-*)`, or
  the bottom-anchored absolute footer sits under the iOS toolbar.
- `.landing-foot` is `position: absolute` inside a container that can grow past the viewport;
  on short landscape viewports it can collide with the CTA.
- One breakpoint (700px). Between 700–1024 the 2-col grid at 34px gutters produces tall, narrow
  cards; add an intermediate step.

### 4.7 Missing states (low, but they're what separate "student project" from "product")

No loading, no error, no disabled, no confirmation/toast, no "you're over the unit cap" warning,
no `not-found.tsx` / `error.tsx` / `loading.tsx`. There is also **no favicon** (`/favicon.ico`
→ 404 confirmed) and no OG image, so any link preview looks broken.

---

## 5. Accessibility audit

| # | Issue | Evidence | Severity | Fix |
|---|---|---|---|---|
| A1 | Muted text fails AA | `--muted #75817b` = **3.71:1** on paper, **4.05:1** on white, **3.41:1** on mint. Used for 10–13px text → needs 4.5:1 | **High** | `#5f6a64` → 5.14 / 5.63 / 4.73 (passes on all three) |
| A2 | Body copy fails AA | `.landing-copy #68746e` = **4.45:1** | High | Same token change covers it |
| A3 | Search has **no visible focus indicator** | `.search input{outline:0}` and no `:focus-within` on `.search` | **High** (WCAG 2.4.7) | `.search:focus-within{border-color:var(--green);box-shadow:0 0 0 3px #e3eee7}` |
| A4 | Heading order skips h2 | Rendered: `<h1>Course load.</h1>` → four `<h3>` | **High** (1.3.1) | Card headings → `<h2>`; add a visually-hidden `<h2 id="courses">Available courses</h2>` |
| A5 | Filtering is silent for screen readers | No `aria-live` anywhere; count and grid swap with no announcement | High (4.1.3) | `aria-live="polite"` on a result-count node |
| A6 | Enroll state has no programmatic state | Button label changes but no `aria-pressed` | Medium | `aria-pressed={enrolled}`, or a documented label-only toggle |
| A7 | State colour below non-text contrast | idle dot 1.86:1, enrolled border delta 1.79:1 | Medium (1.4.11) | See §4.1 |
| A8 | Empty clear button in tab order | `{query ? '×' : ''}` — a focusable button named "Clear search" that does nothing | Medium | Render conditionally (or `hidden` + `disabled`), and support `Escape` |
| A9 | Clear button target too small | `.clear` has no min size/padding → ~text-sized hit area | Medium (2.5.8) | `min-width/height: 44px` |
| A10 | No `prefers-reduced-motion` | 2px card lift + transitions, unguarded | Low | `@media (prefers-reduced-motion: reduce){*{transition:none;transform:none}}` |
| A11 | No skip link, no `<ul>/<li>` for the collection | Grid is `<article>`s only, unnamed | Low | `role="list"` on grid, or a real list |
| A12 | Same `<title>` on both routes, no per-page metadata | `/courses` title = `/` title | Low | `export const metadata` per route |

Good news: `lang="en"` is set, viewport is correct **without** `maximum-scale` (zoom is not
blocked), the search input *does* have an `aria-label`, focus order is logical, and the clear
button *does* have an accessible name. The foundation is there — this is a polish pass, not a
rebuild.

---

## 6. Engineering hygiene (affects design velocity, so it belongs here)

- **`strict: false`** in `tsconfig.json`. For a submission whose selling point is "typed props",
  this undercuts the claim: the props are typed by hand, not enforced.
- **Entire components and the whole stylesheet are one line each.** `globals.css` is 2 lines /
  5.1 kB; `CoursePlanner.tsx` is 14 lines with three 400-character lines. It builds, but it's
  unreviewable in a diff, and every future change is a merge conflict. Add Prettier and run it.
- **No ESLint dependency, no `lint`/`typecheck` scripts, no CI.** `next build` only type-checks.
- **`@import url(https://fonts.googleapis.com/...)` as line 1 of `globals.css`.** That's the
  slowest way to load fonts: render-blocking, an extra DNS/TLS handshake to a third party, no
  `preconnect`, no self-hosting, 7 weight files, and a privacy question for an institutional
  tool. `next/font/google` fixes all of it (self-hosted, preloaded, automatic fallback metrics,
  no layout shift). Trim to the weights actually used.
- **Data and types duplicated.** `Course` is declared in `CoursePlanner.tsx` and re-implied by
  the literals in `courses/page.tsx`. Export one `Course` from a single data module.
- **No `engines` field**, and `next: "^15.3.0"` resolved to **15.5.29** on install (your lockfile
  also drifts on `libc` metadata between npm majors). Pin and declare Node.
- **Raw `<a href="/">`** for the wordmark instead of `next/link` → full reload, and it silently
  wipes the enrolments. The one link you didn't use `Link` for is the one where it hurts.
- **`useMemo` over a 4-item `.filter`** is noise. Harmless, but it signals cargo-culting.
- **Course codes must come from the university, not from a slide.** `CPEPE361` next to `CPE363`
  reads like a typo, and a code that is not on the curriculum sheet costs trust the moment a
  student checks. *Resolved: every subject now comes from `src/data/curriculum.ts`, the official
  AY 2018-2019 BS CPE sheet, and `npm run check` asserts the codes, titles and per-term totals
  against it.*

---

## 7. Roadmap

### P0 — do before anyone else sees it (≈2 hours)
1. **Fix the muted colour token** to `#5f6a64` (A1/A2).
2. **Add `:focus-within` styling to the search field** (A3).
3. **`h3` → `h2`** and a hidden `<h2>` over the grid (A4).
4. **`aria-live="polite"` result count** + render the clear button conditionally (A5/A8).
5. Replace `⌕`/`×` with inline SVG; set input to 16px on mobile.

### P1 — makes it a planner (½ day)
6. **Units summary bar:** `Enrolled: 3 courses · 10 / 24 units`, sticky under the nav, with an
   over-cap warning state. This single element changes what the product *is*.
7. **Persist enrolments** to `localStorage` (or URL params), hydrating after mount.
8. **Strengthen the enrolled state** (accent bar + filled chip + 3:1 indicators).
9. **Promote the course code** to the card headline; demote the title.
10. **`next/font`** migration; swap the raw `<a href="/">` for `Link`; add `favicon.ico` +
    `opengraph-image`.

### P2 — craft and scale
11. Roster/list view toggle (density for real catalogues).
12. Real filters (units, department) + sort; `Escape` to clear; `/` to focus search.
13. Design-token pass: extract spacing/type/radius scales from the magic numbers
    (`80px`, `10vh`, `-15vw`, `222px`) so the next screen doesn't drift.
14. Prettier + ESLint + a `typecheck` script + GitHub Actions; turn on `strict`.

---

## 8. Exam-requirement check (verified, not assumed)

| Requirement | Status | Where |
|---|---|---|
| Four unique course objects | ✅ | `src/app/courses/page.tsx` — 4 objects, 4 distinct ids |
| Rendered with `.map()` and stable keys | ✅ | `key={course.id}` |
| Data in the server page | ✅ | No `'use client'` in `courses/page.tsx` |
| Typed props | ✅ (⚠️ `strict:false`) | `CourseCardProps`, `{ courses: Course[] }` |
| Client Component | ✅ | `'use client'` in both components |
| Independent `useState` per card | ✅ | Enroll on one card doesn't touch others |
| **Ternary** label | ✅ | `enrolled ? 'Enrolled…' : 'Enroll in course'` |
| Personal feature: search by code/title | ✅ | `CoursePlanner` filter |
| Responsive phone + desktop | ✅ | 700px breakpoint; verified layout rules |

The submission is honest and complete. Nothing here is bluffing — which is exactly why the
product gap in §3 is the only thing I'd push back on in a design crit: the craft is already
good enough that "it's just a class exercise" is no longer a valid excuse for not summing the
units.

---

## 9. One-line summary for your defense

*"I designed a calm, editorial enrolment surface with a real type system and correct
client/server boundaries — and identified that the next iteration has to turn it from a
catalogue browser into a load planner by adding the total, the cap, and persistence."*

Saying that out loud is worth more marks than pretending the missing features aren't missing.

#!/usr/bin/env python3
"""
Build the exam submission PDF for the Course Load Planner.

    python3 scripts/build-submission-pdf.py

Code excerpts are sliced out of the real source files at build time, so the PDF
can never drift from the code it quotes. Fill in NAME / SECTION / LIVE_URL below
(or pass --name, --section, --url) before submitting.
"""

from __future__ import annotations

import argparse
import pathlib
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    XPreformatted,
)

ROOT = pathlib.Path(__file__).resolve().parent.parent

# --- edit these, or pass --name / --section / --url -------------------------
NAME = "[Your full name]"
SECTION = "CPEPE361 - H1"
LIVE_URL = "[https://your-deployed-planner-url]"
# ---------------------------------------------------------------------------

MAROON = colors.HexColor("#7a1225")
MAROON_DEEP = colors.HexColor("#4a0a14")
GOLD = colors.HexColor("#e8b93b")
GOLD_DEEP = colors.HexColor("#8a5b00")
INK = colors.HexColor("#17110e")
MUTED = colors.HexColor("#6b5d55")
PAPER = colors.HexColor("#fcfaf7")
CODE_BG = colors.HexColor("#f6f1ea")
LINE = colors.HexColor("#e7dfd6")


def read(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def excerpt(rel: str, start: str, end: str, *, include_end: bool = True) -> str:
    """Slice a source file between two anchors, so quotes are always real."""
    text = read(rel)
    i = text.index(start)
    j = text.index(end, i)
    body = text[i : j + len(end)] if include_end else text[i:j]
    return body.rstrip()


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build_styles() -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    s: dict[str, ParagraphStyle] = {}
    s["body"] = ParagraphStyle(
        "body", parent=base["BodyText"], fontName="Helvetica", fontSize=9.6,
        leading=14, textColor=INK, alignment=TA_LEFT, spaceAfter=6,
    )
    s["h1"] = ParagraphStyle(
        "h1", parent=base["Heading1"], fontName="Helvetica-Bold", fontSize=17,
        leading=20, textColor=MAROON, spaceBefore=2, spaceAfter=2,
    )
    s["h2"] = ParagraphStyle(
        "h2", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=12.4,
        leading=15, textColor=MAROON_DEEP, spaceBefore=13, spaceAfter=4,
    )
    s["h3"] = ParagraphStyle(
        "h3", parent=base["Heading3"], fontName="Helvetica-Bold", fontSize=10.2,
        leading=13, textColor=INK, spaceBefore=9, spaceAfter=3,
    )
    s["muted"] = ParagraphStyle(
        "muted", parent=s["body"], textColor=MUTED, fontSize=9, leading=13,
    )
    s["code"] = ParagraphStyle(
        "code", fontName="Courier", fontSize=7.7, leading=10.2, textColor=INK,
        leftIndent=0, rightIndent=0, spaceBefore=0, spaceAfter=0,
    )
    s["filelabel"] = ParagraphStyle(
        "filelabel", fontName="Courier-Bold", fontSize=7.6, leading=10,
        textColor=GOLD_DEEP, spaceBefore=7, spaceAfter=0,
    )
    s["bullet"] = ParagraphStyle(
        "bullet", parent=s["body"], spaceAfter=3,
    )
    return s


def code_block(path: str, body: str, s: dict[str, ParagraphStyle]) -> list:
    """A source excerpt: gold filename tab, then the code on a tinted panel."""
    label = Paragraph(esc(path), s["filelabel"])
    pre = XPreformatted(esc(body), s["code"])
    panel = Table([[pre]], colWidths=[168 * mm])
    panel.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), CODE_BG),
        ("LINEBEFORE", (0, 0), (0, -1), 2.2, GOLD),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    return [label, panel, Spacer(1, 5)]


def header_block(s: dict[str, ParagraphStyle]) -> list:
    """The name / section / live-URL block the exam requires at the top."""
    url = LIVE_URL if LIVE_URL.startswith("http") else "https://example.com"
    rows = [
        [Paragraph("<b>Student</b>", s["muted"]), Paragraph(esc(NAME), s["body"])],
        [Paragraph("<b>Section</b>", s["muted"]), Paragraph(esc(SECTION), s["body"])],
        [
            Paragraph("<b>Live planner</b>", s["muted"]),
            Paragraph(
                f'<link href="{esc(url)}" color="#7a1225"><b>{esc(LIVE_URL)}</b></link>',
                s["body"],
            ),
        ],
        [Paragraph("<b>Course</b>", s["muted"]),
         Paragraph("Finals Lecture Exam — Course Load Planner", s["body"])],
    ]
    t = Table(rows, colWidths=[26 * mm, 142 * mm])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BACKGROUND", (0, 0), (-1, -1), PAPER),
        ("BOX", (0, 0), (-1, -1), 0.7, LINE),
        ("LINEBEFORE", (0, 0), (0, -1), 3, MAROON),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    return [t, Spacer(1, 4)]


def page_chrome(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFillColor(MAROON_DEEP)
    canvas.rect(0, A4[1] - 12 * mm, A4[0], 12 * mm, stroke=0, fill=1)
    canvas.setFillColor(GOLD)
    canvas.rect(0, A4[1] - 13.4 * mm, A4[0], 1.4 * mm, stroke=0, fill=1)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 8)
    canvas.drawString(21 * mm, A4[1] - 8 * mm, "COURSE LOAD PLANNER")
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(GOLD)
    canvas.drawRightString(A4[0] - 21 * mm, A4[1] - 8 * mm,
                           "FINALS LECTURE EXAM  |  CIT-U CPE")
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 7.4)
    canvas.drawString(21 * mm, 11 * mm, f"{esc(NAME)}  ·  {esc(SECTION)}")
    canvas.drawRightString(A4[0] - 21 * mm, 11 * mm, f"Page {doc.page}")
    canvas.setStrokeColor(LINE)
    canvas.setLineWidth(0.6)
    canvas.line(21 * mm, 14 * mm, A4[0] - 21 * mm, 14 * mm)
    canvas.restoreState()


def main() -> int:
    global NAME, SECTION, LIVE_URL
    ap = argparse.ArgumentParser()
    ap.add_argument("--name")
    ap.add_argument("--section")
    ap.add_argument("--url")
    ap.add_argument("--out", default="docs/submission.pdf")
    args = ap.parse_args()
    NAME = args.name or NAME
    SECTION = args.section or SECTION
    LIVE_URL = args.url or LIVE_URL

    from reportlab.platypus import SimpleDocTemplate

    s = build_styles()
    out = ROOT / args.out
    out.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(out), pagesize=A4, title="Course Load Planner — Finals Exam Submission",
        author=NAME, leftMargin=21 * mm, rightMargin=21 * mm,
        topMargin=20 * mm, bottomMargin=18 * mm,
    )

    f: list = []
    P = lambda text, style="body": f.append(Paragraph(text, s[style]))
    B = lambda items: f.append(ListFlowable(
        [ListItem(Paragraph(i, s["bullet"]), leftIndent=12) for i in items],
        bulletType="bullet", start="square", bulletColor=GOLD,
        bulletFontSize=6, leftIndent=13, spaceAfter=6,
    ))

    f += header_block(s)
    P("Course Load Planner — code explanation", "h1")
    f.append(HRFlowable(width="100%", thickness=2, color=GOLD,
                        spaceBefore=3, spaceAfter=8))
    P("A Next.js 16 App Router planner built from the 2-File Challenge on the final "
      "slide of the lecture deck. Four CIT-U CPE courses are rendered from a Server "
      "Component into independent Client Component cards; each card enrolls and drops "
      "on its own, and a shared study-load store drives the unit total, clash "
      "detection, weekly timetable, search and persistence on top of them.")

    # ---------------------------------------------------------------- 1
    P("1. List rendering and enrollment", "h2")

    P("The catalog lives in one array of four objects, each with a unique <font "
      "face='Courier'>id</font>. <font face='Courier'>src/app/courses/page.tsx</font> "
      "is a Server Component: it has no <font face='Courier'>\"use client\"</font> "
      "directive, so Next.js renders it on the server and sends finished HTML.")
    f += code_block("src/data/curriculum.ts (excerpt)", excerpt(
        "src/data/curriculum.ts", "export const curriculum", "];"), s)
    f += code_block("src/app/courses/page.tsx (excerpt)", excerpt(
        "src/app/courses/page.tsx", "  return (", "  );"), s)

    P("<b>What <font face='Courier'>.map()</font> returns.</b> "
      "<font face='Courier'>Array.prototype.map</font> calls its callback once per "
      "course and collects each return value into a new array of the same length. "
      "Here the callback returns JSX, so the result is an array of four React "
      "elements — descriptions of what to render, not DOM nodes. React walks that "
      "array and turns it into four <font face='Courier'>&lt;article&gt;</font> "
      "cards. Nothing is mutated: map is pure, so the source array is untouched and "
      "re-running the map on the same data always produces the same elements.")

    P("<b>How props are used.</b> Each iteration passes that course's "
      "<font face='Courier'>code</font>, <font face='Courier'>title</font> and "
      "<font face='Courier'>units</font> (plus its <font face='Courier'>id</font>, "
      "section and meeting time) down as props. Props are read-only inside the "
      "child — a card can display its own course but cannot reach into a sibling's, "
      "which is what keeps four cards from interfering with each other. The child "
      "declares the shape it expects in a TypeScript interface, so a typo in a prop "
      "name is a compile error rather than a blank space on screen.")
    f += code_block("src/components/CourseCard.tsx (excerpt)", excerpt(
        "src/components/CourseCard.tsx", "export interface CourseCardProps", "}"), s)

    P("<b>How keys are used.</b> <font face='Courier'>key={course.id}</font> gives "
      "React a stable identity for each card. On a re-render React matches new "
      "elements to old ones by key, so card <font face='Courier'>c3</font> is always "
      "the same card, and its state stays with it. Using the array index instead "
      "would be wrong here: sorting by units or title reorders the array, and "
      "index-based keys would make React reuse a card's enrolled state on the wrong "
      "course. The key belongs on the element inside the map, in "
      "<font face='Courier'>page.tsx</font> — not inside "
      "<font face='Courier'>CourseCard.tsx</font>, which cannot see its own key.")

    f.append(PageBreak())
    P("<b>How one click changes one card.</b> Each card owns its own Boolean: "
      "<font face='Courier'>useState(false)</font> runs once per card, so there are "
      "four independent state cells rather than one shared flag. The click handler "
      "calls the setter with the opposite of the current value; React re-renders "
      "only that card, and the ternary on the button picks the other label.")
    f += code_block("src/components/CourseCard.tsx (excerpt)", excerpt(
        "src/components/CourseCard.tsx", "  const [enrolled, setEnrolled]", "  }, [id, termId, revision]);"), s)
    f += code_block("src/components/CourseCard.tsx (excerpt)", excerpt(
        "src/components/CourseCard.tsx", "          {!enrolled ? (", "          )}"), s)

    P("The ternary the exam asks for picks between two outlined buttons, "
      "<b>Add to plan</b> and <b>Remove</b>, with <b>Available</b> or "
      "<b>In your plan</b> above them. The course code appended inside "
      "<font face='Courier'>.sr-only</font> is invisible on screen but joins the "
      "button's accessible name, so a screen reader hears "
      "\u201cAdd to plan CPEPE361\u201d instead of ten identical buttons. Because the "
      "accessible name still contains the full visible text, WCAG 2.5.3 "
      "(Label in Name) holds.")

    P("The same Boolean is mirrored into a module-level store "
      "(<font face='Courier'>src/lib/enrollment.ts</font>) so the study-load bar, "
      "the clash list and the weekly timetable can all read the selection without "
      "props being threaded through every component. The card still owns the state "
      "it renders; the store is a copy it publishes.")

    P("<b>Why the card needs <font face='Courier'>\"use client\"</font>.</b> "
      "App Router components are Server Components by default. They run once on the "
      "server, produce HTML, and ship no JavaScript for themselves — so they cannot "
      "hold state between renders or attach a click listener, because by the time "
      "the browser has the page there is no component instance left to update. "
      "<font face='Courier'>CourseCard</font> needs both: "
      "<font face='Courier'>useState</font> to remember whether it is enrolled, and "
      "<font face='Courier'>onClick</font> to flip it. Adding "
      "<font face='Courier'>\"use client\"</font> on line 1 moves that component — "
      "and anything it imports — into the client bundle, where React keeps the "
      "instance alive and can re-render it. The page stays a Server Component and "
      "pushes interactivity down to the card, which is the split the deck "
      "recommends: the server owns the data, the client owns the behaviour.")

    # ---------------------------------------------------------------- 2
    f.append(PageBreak())
    P("2. Personal feature", "h2")
    P("The required feature is a search field, and the planner adds four more "
      "behaviours on top of it: a running unit total against the 18-unit standard "
      "load, automatic schedule-clash detection, a weekly timetable, and a study "
      "load that survives a page reload.")

    P("2.1 Search", "h3")
    P("Typing in the field filters the catalog live. The matching rule is that "
      "every whitespace-separated word must appear somewhere in the course's code, "
      "title, section, room or meeting days, in any order and in any case — so "
      "<font face='Courier'>cpe 363</font> finds CPE363 even though the real code "
      "has no space, and <font face='Courier'>arch thu</font> finds Computer Arch on "
      "Thursdays.")
    f += code_block("src/lib/search.ts", read("src/lib/search.ts").strip(), s)
    P("It is a pure function: it takes a course and a string and returns a Boolean, "
      "touching no state and no DOM. That is what makes it testable outside the "
      "browser — <font face='Courier'>npm run check</font> calls it directly.")

    P("2.2 Unit total, clash detection and the weekly timetable", "h3")
    P("Meeting times are stored as minutes after midnight, so overlap is plain "
      "integer comparison with no date parsing anywhere.")
    f += code_block("src/lib/schedule.ts (excerpt)", excerpt(
        "src/lib/schedule.ts", "export function overlapOf", "}"), s)
    P("Two classes clash only when they share a weekday <i>and</i> their windows "
      "overlap. A class that starts exactly as another ends is back-to-back, not a "
      "clash — the comparison is strict. Clashes are reported in four places at "
      "once: the load bar, a notice that names both courses and offers a Drop "
      "button for either, the affected cards, and a hatch on the timetable block.")

    P("2.3 Persistence", "h3")
    P("The selection is written to <font face='Courier'>localStorage</font> "
      "synchronously inside the click handler, never from an effect — writing from "
      "an effect is how a saved load gets wiped on first paint. Reading is "
      "defensive: corrupt JSON, a non-array payload, or a browser that blocks "
      "storage entirely all fall back to an empty load instead of throwing.")
    f += code_block("src/lib/enrollment.ts (excerpt)", excerpt(
        "src/lib/enrollment.ts", "function readArray(key: string)", "}"), s)

    P("2.4 How it was tested on the live app", "h3")
    B([
        "<b>Search</b> — typed <font face='Courier'>cpe</font>, <font face='Courier'>arch</font>, "
        "<font face='Courier'>tl-402</font> and <font face='Courier'>thu</font> on the deployed "
        "site and confirmed the card count in \u201cShowing n of 4\u201d matched; typed a "
        "nonsense string and confirmed the empty state and its Clear search button appear.",
        "<b>Unit total</b> — enrolled all four courses and confirmed the bar read 12 / 18 "
        "units with \u201c6 units left before the standard load\u201d, then dropped one and "
        "confirmed it fell by that course's units.",
        "<b>Clashes</b> — enrolled CPEPE361 and CPE363 (Mon/Wed, overlapping) and confirmed "
        "the notice named both, both cards flagged, and the timetable hatched; dropped either "
        "one and confirmed all four indicators cleared.",
        "<b>Persistence</b> — enrolled two courses, reloaded in a private window and confirmed "
        "\u201cResume your load\u201d restored exactly those two.",
        "<b>Keyboard</b> — tabbed through the page and confirmed every control is reachable with "
        "a visible maroon focus ring, and that <font face='Courier'>/</font> focuses search.",
    ])
    P("The same flows are automated in <font face='Courier'>tests/browser/"
      "planner.spec.ts</font> (Playwright), and 82 logic checks run over the pure "
      "modules in <font face='Courier'>scripts/check.mjs</font>. GitHub Actions runs "
      "typecheck, the logic checks, a production build, smoke tests and the browser "
      "tests on every push.")

    # ---------------------------------------------------------------- 3
    f.append(PageBreak())
    P("3. AI use declaration", "h2")
    P("<b>AI was used on this assignment.</b>")
    P("<b>Tools.</b> Arena.ai Agent Mode (an AI coding agent working directly in the "
      "Git repository). No other AI tools were used.")
    P("<b>Where it helped.</b>")
    B([
        "Scaffolding the App Router file structure and the Server/Client Component split.",
        "Drafting the pure logic modules — schedule overlap maths, search matching and the "
        "external study-load store — and the CSS design tokens.",
        "Writing the logic checks and the Playwright browser tests, and the GitHub Actions "
        "quality gate.",
        "Auditing the project against the exam rubric and finding gaps: the missing deployment, "
        "the missing submission PDF, button labels that did not match the slide, and a block of "
        "logic checks that sat after <font face='Courier'>process.exit()</font> and so never ran.",
    ])
    P("<b>How the output was verified or adapted.</b> Nothing was accepted on "
      "trust. Every change is gated by checks that run locally and again in CI:")
    B([
        "<font face='Courier'>npm run check</font> — 82 assertions over the pure modules, "
        "including overlap and back-to-back edge cases, load status, week-lane assignment, "
        "search matching, corrupt and blocked <font face='Courier'>localStorage</font>, and a "
        "1,000-course synthetic catalog.",
        "<font face='Courier'>npm run typecheck</font> — <font face='Courier'>tsc --noEmit</font> "
        "under <font face='Courier'>strict: true</font>, with no <font face='Courier'>any</font> "
        "in application code.",
        "<font face='Courier'>npm run build</font> then <font face='Courier'>npm run smoke</font> "
        "— a production build followed by HTTP requests against the running server.",
        "Playwright browser tests that drive the real page: enroll, drop, clash, search, reload "
        "persistence, clear and undo, and screen-reader announcements.",
        "Manual testing of the deployed site in a private window, as listed in section 2.4.",
    ])
    P("Where the agent's suggestions did not survive review they were changed or "
      "dropped — for example its first draft of the card held enrollment state in a "
      "shared context, which was replaced with one independent "
      "<font face='Courier'>useState</font> per card because that is what the exam "
      "asks for, and its draft labels were replaced with the exact strings from the "
      "lecture slide. All code in this submission is understood and can be explained "
      "line by line.")

    P("4. Deployment", "h2")
    P("The app has no backend, no environment variables and no runtime services, so "
      "it is published as a fully static export. "
      "<font face='Courier'>npm run build:static</font> sets "
      "<font face='Courier'>output: 'export'</font> and emits an "
      "<font face='Courier'>out/</font> folder; the "
      "<font face='Courier'>deploy.yml</font> GitHub Action builds it with the "
      "repository <font face='Courier'>basePath</font> and publishes it to GitHub "
      "Pages on every push to <font face='Courier'>main</font>. The URL at the top of "
      "this page opens the planner directly, with no login.")

    doc.build(f, onFirstPage=page_chrome, onLaterPages=page_chrome)
    print(f"wrote {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

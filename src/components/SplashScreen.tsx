'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  DEFAULT_TERM_ID,
  STANDARD_LOAD_UNITS,
  TERMS,
  coursesForTerm,
} from '@/data/curriculum';
import { useActiveTerm, useStudyLoad } from '@/lib/enrollment';
import { buildWeek, courseSwatch, findConflicts, isScheduled, summarize } from '@/lib/schedule';
import { blockBox } from '@/lib/weekblocks';
import LogoMark from './LogoMark';

/**
 * Branded splash for the first page view of a browser session.
 *
 * The week draws itself: five day columns and a handful of hour rules fade in,
 * then the shapes drop in one at a time while the unit counter climbs to the
 * saved total. It hands off to the hero's "Saved load" card with a FLIP
 * transform, so the card appears to travel from the splash into the page rather
 * than being swapped.
 *
 * Three rules shape the whole component.
 *
 * 1. It never invents a schedule. When the saved plan has no announced meeting
 *    times — which is every subject today — the shapes are decorative bars with
 *    no text on them: no code, no room, no hour. They are never stored, and the
 *    counter still ends at the real saved total.
 * 2. It never fakes a wait. The clock is clamped to 900ms minimum and 1800ms
 *    maximum, and any click, key or touch ends it early.
 * 3. It never reads storage during render — `useStudyLoad` hydrates in an
 *    effect, so server and client markup are identical on the first paint.
 */

const SESSION_KEY = 'clp.splash.v1';

/** Hour rules drawn before any class, and the gap between their fades. */
const HOUR_RULES = 5;
const RULE_STAGGER = 40;
/** Shapes drop in one at a time, this far apart. */
const BLOCK_STAGGER = 140;
const BLOCK_DURATION = 280;
/** Shapes wait for the empty week to read before the first one lands. */
const BLOCKS_START = 200;
/** Pause on the finished week so the total is legible before the handoff. */
const HOLD = 250;
const MIN_VISIBLE = 900;
const MAX_VISIBLE = 1800;
const LEAVE = 300;
/** Reduced motion: no build at all, just the final state and a cross-fade. */
const REDUCED_HOLD = 600;

const COLUMN_LABELS = ['M', 'T', 'W', 'T', 'F'] as const;

/**
 * Fixed decorative shapes for a plan with no announced times. Positions and
 * colours only; no course, no text, nothing that could be mistaken for a real
 * class or written back to storage.
 */
const DECORATIVE: { column: number; top: number; height: number; code: string }[] = [
  { column: 0, top: 12, height: 26, code: 'MON' },
  { column: 1, top: 34, height: 34, code: 'TUE' },
  { column: 2, top: 8, height: 22, code: 'WED' },
  { column: 3, top: 44, height: 30, code: 'THU' },
];

const TERM_IDS = TERMS.map((term) => term.id);

interface SplashBlock {
  key: string;
  /** Real subject code, or null for a decorative shape. */
  courseId: string | null;
  units: number;
  /** Column index, 0 = Monday. */
  column: number;
  lane: number;
  lanes: number;
  top: number;
  height: number;
  color: string;
  /** Drop order; the millisecond this block finishes landing. */
  order: number;
  landsAt: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function hasSeenSplash(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1';
  } catch {
    // Storage blocked (private mode): show the splash rather than crash.
    return false;
  }
}

function markSplashSeen(): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // Nothing to do; the splash will simply play again next load.
  }
}

/** Decorative bars, one per weekday column, in the same palette real courses use. */
function decorativeBlocks(): SplashBlock[] {
  return DECORATIVE.map((shape, index) => ({
    key: `deco-${index}`,
    courseId: null,
    units: 0,
    column: shape.column,
    lane: 0,
    lanes: 1,
    top: shape.top,
    height: shape.height,
    color: courseSwatch(shape.code).bar,
    order: index,
    landsAt: BLOCKS_START + index * BLOCK_STAGGER + BLOCK_DURATION,
  }));
}

/** Flatten the real week into drop-ordered blocks positioned by meeting minutes. */
function toSplashBlocks(termId: string, ids: ReadonlySet<string>): SplashBlock[] {
  const pool = coursesForTerm(termId);
  const week = buildWeek(pool, ids, findConflicts(pool, ids));
  const columns = week.days.filter((entry) => entry.day !== 'Sat').slice(0, 5);

  const blocks: SplashBlock[] = [];
  columns.forEach(({ items }, column) => {
    // layoutDay already sorts by start time, so this walk is day-then-start.
    for (const { course, meeting, lane, lanes } of items) {
      const box = blockBox(meeting, week.start, week.end);
      const order = blocks.length;
      blocks.push({
        key: `${course.id}-${column}`,
        courseId: course.id,
        units: course.units,
        column,
        lane,
        lanes,
        top: box.top,
        height: Math.max(box.height, 6),
        color: courseSwatch(course.code, meeting.tone).bar,
        order,
        landsAt: BLOCKS_START + order * BLOCK_STAGGER + BLOCK_DURATION,
      });
    }
  });
  return blocks;
}

export default function SplashScreen() {
  const termId = useActiveTerm(TERM_IDS, DEFAULT_TERM_ID);
  const { ids, hydrated } = useStudyLoad(termId);

  /* Nothing is in the DOM until an effect decides the splash is due, so the
   * server render and the first client render match exactly. */
  const [shown, setShown] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [removed, setRemoved] = useState(false);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const overflowRef = useRef('');
  const doneRef = useRef(false);

  /* A course meeting twice a week draws two blocks but must only be counted
   * once, or the counter would overshoot the real total. */
  const blocks = useMemo(() => {
    if (!hydrated) return [];
    const planned = coursesForTerm(termId).filter(
      (course) => ids.has(course.id) && isScheduled(course),
    );
    return planned.length > 0 ? toSplashBlocks(termId, ids) : decorativeBlocks();
  }, [hydrated, ids, termId]);

  const realTotal = useMemo(
    () => summarize(coursesForTerm(termId), ids).units,
    [ids, termId],
  );
  /** True when the shapes are real classes, so their units can be summed. */
  const counting = blocks.some((block) => block.courseId !== null);

  const buildEnd =
    blocks.length > 0 ? BLOCKS_START + (blocks.length - 1) * BLOCK_STAGGER + BLOCK_DURATION : 0;
  const visibleEnd = Math.min(MAX_VISIBLE, Math.max(MIN_VISIBLE, buildEnd) + HOLD);

  /* Hydration lands one render after mount, which is when the block count — and
   * so the finish time — first becomes real. The clock reads this ref rather than
   * a value captured on the first render, so a late-arriving load is never cut
   * short by a limit computed while the week was still empty. */
  const visibleEndRef = useRef(visibleEnd);
  visibleEndRef.current = visibleEnd;

  const landedUnits = useMemo(() => {
    if (!counting) return 0;
    const counted = new Set<string>();
    let units = 0;
    for (const block of blocks) {
      if (block.courseId && block.landsAt <= elapsed && !counted.has(block.courseId)) {
        counted.add(block.courseId);
        units += block.units;
      }
    }
    return units;
  }, [blocks, counting, elapsed]);

  /**
   * Where the counter reads. With real classes it is the sum of what has landed;
   * with decorative shapes there are no units to sum, so it tracks the landing
   * progress and still finishes on exactly the saved total.
   */
  const shownUnits = useMemo(() => {
    if (counting) return Math.min(landedUnits, realTotal);
    if (blocks.length === 0) return 0;
    const landed = blocks.filter((block) => block.landsAt <= elapsed).length;
    return Math.round((realTotal * landed) / blocks.length);
  }, [blocks, counting, elapsed, landedUnits, realTotal]);

  const percent = Math.min(100, Math.round((shownUnits / STANDARD_LOAD_UNITS) * 100));

  /** Fly the mini-week onto the hero card, then drop the overlay. */
  const beginLeave = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);

    const card = cardRef.current;
    const hero = document.querySelector<HTMLElement>('.landing-preview');

    /* FLIP: measure both cards, then animate the splash card into the hero's
       position and size. Without a measurable target, or with reduced motion,
       the backdrop cross-fade alone carries the handoff. */
    if (card && hero && !prefersReducedMotion()) {
      const from = card.getBoundingClientRect();
      const to = hero.getBoundingClientRect();
      if (from.width > 0 && from.height > 0 && to.width > 0 && to.height > 0) {
        card.style.transformOrigin = 'top left';
        card.style.transition = `transform ${LEAVE}ms var(--ease)`;
        card.style.transform = [
          `translate(${to.left - from.left}px, ${to.top - from.top}px)`,
          `scale(${to.width / from.width}, ${to.height / from.height})`,
        ].join(' ');
      }
    }

    window.setTimeout(() => {
      setRemoved(true);
      document.body.style.overflow = overflowRef.current;
      /* Hand focus to the page's main heading so a keyboard user lands somewhere
         sensible. tabindex="-1" makes it focusable without adding a tab stop. */
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }, LEAVE);
  }, []);

  useEffect(() => {
    if (removed) return;
    if (hasSeenSplash()) {
      setRemoved(true);
      return;
    }

    markSplashSeen();
    overflowRef.current = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setShown(true);

    /* Any input finishes the build immediately — the splash is an intro, never
       an obstacle. */
    const skip = () => beginLeave();
    window.addEventListener('pointerdown', skip);
    window.addEventListener('keydown', skip);
    window.addEventListener('touchstart', skip, { passive: true });

    const reduced = prefersReducedMotion();
    let tick: ReturnType<typeof setInterval> | undefined;
    let cap: ReturnType<typeof setTimeout> | undefined;

    if (reduced) {
      // No build: the finished week shows at once and cross-fades after a beat.
      setElapsed(MAX_VISIBLE);
      cap = setTimeout(beginLeave, REDUCED_HOLD);
    } else {
      const startedAt = Date.now();
      tick = setInterval(() => {
        const now = Date.now() - startedAt;
        setElapsed(now);
        if (now >= visibleEndRef.current) beginLeave();
      }, 40);
      /* Hard ceiling: if reading state or painting ever runs long, the page is
         shown rather than the splash being allowed to overrun. */
      cap = setTimeout(beginLeave, MAX_VISIBLE);
    }

    return () => {
      if (tick) clearInterval(tick);
      if (cap) clearTimeout(cap);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('touchstart', skip);
      // Route change mid-splash must not leave the page unscrollable.
      document.body.style.overflow = overflowRef.current;
    };
  }, [removed, beginLeave]);

  if (removed || !shown) return null;

  return (
    <div
      className="splash"
      data-leaving={leaving || undefined}
      role="status"
      aria-live="polite"
      aria-busy={leaving ? 'false' : 'true'}
    >
      <div className="splash-backdrop" />

      {/* Everything visual is decorative while loading; the live region announces
          the hidden line below instead of every counter step. */}
      <div className="splash-stack" aria-hidden="true">
        <p className="splash-mark">
          <LogoMark className="splash-logo" />
        </p>

        <p className="splash-title">Course Load Planner</p>
        <p className="splash-tagline">One course at a time.</p>

        <div className="splash-card" ref={cardRef}>
          <div className="splash-week">
            <div className="splash-head">
              {COLUMN_LABELS.map((label, index) => (
                <span key={`${label}-${index}`}>{label}</span>
              ))}
            </div>

            <div className="splash-track">
              {/* The stagger lives in the JS constants and is handed to the CSS as
                  a custom property, so the hour rules, the shape drops and the
                  counter's `landsAt` maths cannot drift apart. */}
              {Array.from({ length: HOUR_RULES }, (_, index) => (
                <span
                  key={`rule-${index}`}
                  className="splash-rule"
                  style={{ '--i': index, '--stagger': RULE_STAGGER } as CSSProperties}
                />
              ))}

              {[1, 2, 3, 4].map((column) => (
                <span
                  key={`col-${column}`}
                  className="splash-col"
                  style={{ '--column': column } as CSSProperties}
                />
              ))}

              {blocks.map((block) => (
                <span
                  key={block.key}
                  className="splash-block"
                  data-decorative={block.courseId === null || undefined}
                  style={
                    {
                      '--column': block.column,
                      '--lane': block.lane,
                      '--lanes': block.lanes,
                      '--top': block.top,
                      '--height': block.height,
                      '--i': block.order,
                      '--stagger': BLOCK_STAGGER,
                      '--offset': BLOCKS_START,
                      '--dur': BLOCK_DURATION,
                      '--block-color': block.color,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          </div>
        </div>

        <p className="splash-readout">
          <span className="splash-units">
            {shownUnits}
            <span> / {STANDARD_LOAD_UNITS} units</span>
          </span>
        </p>

        <div className="splash-meter" style={{ '--load': `${percent}%` } as CSSProperties}>
          <span />
        </div>
      </div>

      <p className="sr-only">Loading your course plan</p>
    </div>
  );
}

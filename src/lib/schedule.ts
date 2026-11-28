import type { Course, Meeting, Weekday } from '@/data/courses';

/*
 * Pure schedule maths. Everything here is plain data in, plain data out, so it
 * can be checked with `npm run check` without a browser or a React tree.
 *
 * Note: values are never imported through the `@/` alias in src/lib. The check
 * script loads these files straight through Node, which cannot resolve it.
 * Type-only imports are erased, so they are fine.
 */

/** Display order for the week. Saturday only appears if a selected course meets on it. */
export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Hours and minutes → minutes after midnight. `toMinutes(9, 30)` is 570. */
export function toMinutes(hours: number, minutes = 0): number {
  return hours * 60 + minutes;
}

/** 570 → "09:30". The planner uses a 24-hour clock so times line up in mono. */
export function formatTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatDays(days: Weekday[]): string {
  return days.join(' · ');
}

export function formatRange(start: number, end: number): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

/** "Mon · Wed 09:00–10:30" */
export function formatMeeting(meeting: Meeting): string {
  return `${formatDays(meeting.days)} ${formatRange(meeting.start, meeting.end)}`;
}

export interface Overlap {
  /** Days both meetings share. */
  days: Weekday[];
  start: number;
  end: number;
}

/** Where two meetings collide, or null. Back-to-back classes do not collide. */
export function overlapOf(a: Meeting, b: Meeting): Overlap | null {
  const days = a.days.filter((day) => b.days.includes(day));
  if (days.length === 0) return null;

  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return start < end ? { days, start, end } : null;
}

/** Two meetings collide only if they share a day and their times intersect. */
export function meetingsOverlap(a: Meeting, b: Meeting): boolean {
  return overlapOf(a, b) !== null;
}

/** Alias kept for the overlap helper set (`toMinutes`, `overlaps`, `getConflicts`, `getGridRange`). */
export const overlaps = meetingsOverlap;

/**
 * Selected courses whose meetings collide, keyed by course id.
 * Only selected courses are reported: a clash you don't have isn't a warning.
 */
export function findConflicts(
  courses: Course[],
  selected: ReadonlySet<string>,
): Map<string, Course[]> {
  const chosen = courses.filter((course) => selected.has(course.id));
  const conflicts = new Map<string, Course[]>();

  for (let i = 0; i < chosen.length; i += 1) {
    for (let j = i + 1; j < chosen.length; j += 1) {
      const a = chosen[i];
      const b = chosen[j];
      if (!meetingsOverlap(a.meeting, b.meeting)) continue;
      conflicts.set(a.id, [...(conflicts.get(a.id) ?? []), b]);
      conflicts.set(b.id, [...(conflicts.get(b.id) ?? []), a]);
    }
  }

  return conflicts;
}

/** Alias of `findConflicts`. */
export const getConflicts = findConflicts;

/** How many distinct pairs collide, counted once per pair rather than per course. */
export function countClashes(conflicts: Map<string, Course[]>): number {
  const pairs = new Set<string>();
  for (const [id, others] of conflicts) {
    for (const other of others) {
      pairs.add([id, other.id].sort().join('|'));
    }
  }
  return pairs.size;
}

export interface Clash {
  a: Course;
  b: Course;
  overlap: Overlap;
}

/** Each colliding pair once, with the exact window they share. */
export function listClashes(courses: Course[], selected: ReadonlySet<string>): Clash[] {
  const chosen = courses.filter((course) => selected.has(course.id));
  const clashes: Clash[] = [];

  for (let i = 0; i < chosen.length; i += 1) {
    for (let j = i + 1; j < chosen.length; j += 1) {
      const overlap = overlapOf(chosen[i].meeting, chosen[j].meeting);
      if (overlap) clashes.push({ a: chosen[i], b: chosen[j], overlap });
    }
  }

  return clashes;
}

export interface Load {
  count: number;
  units: number;
}

export function summarize(courses: Course[], selected: ReadonlySet<string>): Load {
  return courses.reduce<Load>(
    (load, course) =>
      selected.has(course.id)
        ? { count: load.count + 1, units: load.units + course.units }
        : load,
    { count: 0, units: 0 },
  );
}

export type LoadLevel = 'empty' | 'under' | 'full' | 'over';

export interface LoadStatus {
  level: LoadLevel;
  /** Units still available before the standard load; negative when over it. */
  remaining: number;
}

export function loadStatus(units: number, standard: number): LoadStatus {
  const remaining = standard - units;
  if (units === 0) return { level: 'empty', remaining };
  if (remaining > 0) return { level: 'under', remaining };
  return { level: remaining === 0 ? 'full' : 'over', remaining };
}

/* ---------------------------------------------------------------------------
   Week layout
   ------------------------------------------------------------------------- */

export interface WeekItem {
  course: Course;
  /** Column within a run of overlapping classes, so clashes sit side by side. */
  lane: number;
  lanes: number;
  clash: boolean;
}

export interface WeekDay {
  day: Weekday;
  items: WeekItem[];
}

export interface Week {
  days: WeekDay[];
  /** Visible time range in minutes, aligned to whole hours. */
  start: number;
  end: number;
}

const DAY_START = 8 * 60;
const DAY_END = 17 * 60;

/**
 * Visible time range for the week grid. Uses the current load when it is
 * non-empty, otherwise the whole catalog, then expands to at least 08:00–17:00
 * so 08:00 classes never fall off a 10:00–16:00 window.
 */
export function getGridRange(
  courses: Course[],
  selected: ReadonlySet<string>,
): { start: number; end: number } {
  const pool =
    selected.size === 0 ? courses : courses.filter((course) => selected.has(course.id));

  if (pool.length === 0) {
    return { start: DAY_START, end: DAY_END };
  }

  const first = Math.min(...pool.map((course) => course.meeting.start));
  const last = Math.max(...pool.map((course) => course.meeting.end));
  return {
    start: Math.min(DAY_START, Math.floor(first / 60) * 60),
    end: Math.max(DAY_END, Math.ceil(last / 60) * 60),
  };
}

/**
 * Stable swatch for a course, hashed from its code so cards and the week grid
 * stay in step. Fills are light tints; bars and ink meet WCAG AA on those tints.
 */
export interface CourseSwatch {
  bar: string;
  fill: string;
  ink: string;
}

const COURSE_PALETTE: CourseSwatch[] = [
  { bar: '#7a1225', fill: '#f9eaec', ink: '#4a0a14' },
  { bar: '#8a5b00', fill: '#fdf4df', ink: '#5c3d00' },
  { bar: '#5c0d1b', fill: '#f3e2e6', ink: '#4a0a14' },
  { bar: '#4a3728', fill: '#f3ebe4', ink: '#17110e' },
  { bar: '#9a1c38', fill: '#fbecef', ink: '#4a0a14' },
  { bar: '#6b4500', fill: '#f8edd4', ink: '#4a3000' },
  { bar: '#3d2817', fill: '#efe6dc', ink: '#17110e' },
  { bar: '#7a1225', fill: '#f4dfe3', ink: '#4a0a14' },
];

export function courseSwatch(code: string): CourseSwatch {
  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return COURSE_PALETTE[hash % COURSE_PALETTE.length];
}

/** Assign lanes to one day's classes: overlapping runs share the width. */
function layoutDay(entries: Course[], clashing: ReadonlySet<string>): WeekItem[] {
  const sorted = [...entries].sort(
    (a, b) => a.meeting.start - b.meeting.start || a.meeting.end - b.meeting.end,
  );

  const items: WeekItem[] = [];
  let run: WeekItem[] = [];
  let laneEnds: number[] = [];
  let runEnd = -1;

  const closeRun = () => {
    for (const item of run) item.lanes = laneEnds.length;
    items.push(...run);
    run = [];
    laneEnds = [];
  };

  for (const course of sorted) {
    if (run.length > 0 && course.meeting.start >= runEnd) closeRun();

    let lane = laneEnds.findIndex((end) => end <= course.meeting.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = course.meeting.end;
    runEnd = Math.max(runEnd, course.meeting.end);

    run.push({ course, lane, lanes: 1, clash: clashing.has(course.id) });
  }
  closeRun();

  return items;
}

/**
 * The selected courses laid out Monday to Friday (Saturday only when needed),
 * with a time range trimmed to what is actually scheduled.
 */
export function buildWeek(
  courses: Course[],
  selected: ReadonlySet<string>,
  conflicts: Map<string, Course[]>,
): Week {
  const chosen = courses.filter((course) => selected.has(course.id));
  const clashing = new Set(conflicts.keys());

  const showSaturday = chosen.some((course) => course.meeting.days.includes('Sat'));
  const shown = showSaturday ? WEEKDAYS : WEEKDAYS.filter((day) => day !== 'Sat');

  const days = shown.map((day) => ({
    day,
    items: layoutDay(
      chosen.filter((course) => course.meeting.days.includes(day)),
      clashing,
    ),
  }));

  const { start, end } = getGridRange(courses, selected);
  return { days, start, end };
}

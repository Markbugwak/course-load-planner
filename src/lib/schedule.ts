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

const DEFAULT_START = 8 * 60;
const MIN_SPAN = 6 * 60;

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

  if (chosen.length === 0) {
    return { days, start: DEFAULT_START, end: DEFAULT_START + 9 * 60 };
  }

  const first = Math.min(...chosen.map((course) => course.meeting.start));
  const last = Math.max(...chosen.map((course) => course.meeting.end));
  const start = Math.floor(first / 60) * 60;
  const end = Math.max(Math.ceil(last / 60) * 60, start + MIN_SPAN);

  return { days, start, end };
}

import type { Course, Meeting, Weekday } from '@/data/curriculum';

/*
 * Pure schedule maths. Everything here is plain data in, plain data out, so it
 * can be checked with `npm run check` without a browser or a React tree.
 *
 * Values are never imported through the `@/` alias in src/lib: the check script
 * loads these files straight through Node, which cannot resolve it. Type-only
 * imports are erased, so they are fine.
 *
 * Every function here tolerates a course with no published meeting. No official
 * schedule exists yet, so `meetings: null` is the normal case, not an edge case
 * — `getConflicts` and `getGridRange` must never throw on it.
 */

/** Display order for the week. Saturday appears only if a planned course meets then. */
export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Default visible window, widened to fit whatever is actually planned. */
export const DAY_START = 8 * 60;
export const DAY_END = 17 * 60;

/** Hours and minutes → minutes after midnight. `toMinutes(9, 30)` is 570. */
export function toMinutes(hours: number, minutes = 0): number {
  return hours * 60 + minutes;
}

/** 570 → "09:30". Zero-padded, so 08:00 never renders as 8:00. */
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

/** Every meeting of a course, or none. Never throws on a null list. */
export function meetingsOf(course: Pick<Course, 'meetings'>): Meeting[] {
  return course.meetings ?? [];
}

/** True when a course has at least one published meeting. */
export function isScheduled(course: Pick<Course, 'meetings'>): boolean {
  return meetingsOf(course).length > 0;
}

export interface Overlap {
  /** Days both meetings share. */
  days: Weekday[];
  start: number;
  end: number;
}

/**
 * Where two meetings collide, or null.
 *
 * Two meetings clash when they share a day and `startA < endB && startB < endA`,
 * compared as integer minutes — never as strings, where "9:00" would sort after
 * "13:00". Back-to-back classes (end === start) do not clash.
 */
export function overlapOf(a: Meeting, b: Meeting): Overlap | null {
  const days = a.days.filter((day) => b.days.includes(day));
  if (days.length === 0) return null;
  if (!(a.start < b.end && b.start < a.end)) return null;

  return { days, start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) };
}

/** Two meetings collide only if they share a day and their times intersect. */
export function meetingsOverlap(a: Meeting, b: Meeting): boolean {
  return overlapOf(a, b) !== null;
}

/** Alias kept for the shared helper set. */
export const overlaps = meetingsOverlap;

/**
 * Do two courses clash at all? Unscheduled courses are skipped, so a course with
 * no published time can never be reported as a conflict.
 */
export function coursesClash(a: Pick<Course, 'meetings'>, b: Pick<Course, 'meetings'>): boolean {
  return meetingsOf(a).some((ma) => meetingsOf(b).some((mb) => meetingsOverlap(ma, mb)));
}

/** The first concrete overlap between two courses, for the card's clash line. */
export function firstOverlap(
  a: Pick<Course, 'meetings'>,
  b: Pick<Course, 'meetings'>,
): { meeting: Meeting; overlap: Overlap } | null {
  for (const ma of meetingsOf(a)) {
    for (const mb of meetingsOf(b)) {
      const overlap = overlapOf(ma, mb);
      if (overlap) return { meeting: mb, overlap };
    }
  }
  return null;
}

/**
 * Planned courses whose meetings collide, keyed by course id.
 * Only planned courses are reported: a clash you don't have isn't a warning, and
 * an unscheduled course has no meeting to collide with.
 */
export function findConflicts(
  courses: Course[],
  selected: ReadonlySet<string>,
): Map<string, Course[]> {
  const chosen = courses.filter((course) => selected.has(course.id) && isScheduled(course));
  const conflicts = new Map<string, Course[]>();

  for (let i = 0; i < chosen.length; i += 1) {
    for (let j = i + 1; j < chosen.length; j += 1) {
      if (!coursesClash(chosen[i], chosen[j])) continue;
      const a = chosen[i];
      const b = chosen[j];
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
  const chosen = courses.filter((course) => selected.has(course.id) && isScheduled(course));
  const clashes: Clash[] = [];

  for (let i = 0; i < chosen.length; i += 1) {
    for (let j = i + 1; j < chosen.length; j += 1) {
      const found = firstOverlap(chosen[i], chosen[j]);
      if (found) clashes.push({ a: chosen[i], b: chosen[j], overlap: found.overlap });
    }
  }

  return clashes;
}

export interface Load {
  count: number;
  units: number;
}

/**
 * Unit total for a plan. Unscheduled courses count in full — they are still
 * subjects you intend to take, they just have no published time yet.
 */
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

/**
 * Under the standard is normal, exactly at it is "Full standard load", and over
 * it is a calm warning rather than an error — several curriculum terms exceed
 * 22 units on their own.
 */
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
  meeting: Meeting;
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

/**
 * Visible time range for the week grid: the span of what is actually planned,
 * widened to whole hours, but never smaller than 08:00–17:00 so an 08:00 class
 * never falls outside a 10:00–16:00 window.
 *
 * With nothing scheduled it returns the default range rather than a zero-width
 * one, so callers can still divide by `end - start`.
 */
export function getGridRange(
  courses: Course[],
  selected: ReadonlySet<string>,
): { start: number; end: number } {
  const planned = courses
    .filter((course) => selected.has(course.id))
    .flatMap((course) => meetingsOf(course));

  if (planned.length === 0) return { start: DAY_START, end: DAY_END };

  const first = Math.min(...planned.map((meeting) => meeting.start));
  const last = Math.max(...planned.map((meeting) => meeting.end));
  return {
    start: Math.min(DAY_START, Math.floor(first / 60) * 60),
    end: Math.max(DAY_END, Math.ceil(last / 60) * 60),
  };
}

/** Which days actually have a planned class, in week order. */
export function plannedDays(courses: Course[], selected: ReadonlySet<string>): Weekday[] {
  const used = new Set<Weekday>();
  for (const course of courses) {
    if (!selected.has(course.id)) continue;
    for (const meeting of meetingsOf(course)) {
      for (const day of meeting.days) used.add(day);
    }
  }
  return WEEKDAYS.filter((day) => used.has(day));
}

/**
 * Stable swatch for a course, hashed from its code for cards and decorative
 * previews. An explicit gold/maroon tone produces a solid, high-contrast
 * timetable block when the meeting specifies one.
 */
export interface CourseSwatch {
  bar: string;
  fill: string;
  ink: string;
}

const COURSE_PALETTE: CourseSwatch[] = [
  { bar: '#7a1022', fill: '#f9e9ec', ink: '#4a0a14' },
  { bar: '#8a5b00', fill: '#fbf1d9', ink: '#5c3d00' },
  { bar: '#5c0d1b', fill: '#f3e2e6', ink: '#4a0a14' },
  { bar: '#4a3728', fill: '#f3ebe4', ink: '#17110e' },
  { bar: '#9a1c38', fill: '#fbecef', ink: '#4a0a14' },
  { bar: '#6b4500', fill: '#f8edd4', ink: '#4a3000' },
  { bar: '#3d2817', fill: '#efe6dc', ink: '#17110e' },
  { bar: '#7a1022', fill: '#f4dfe3', ink: '#4a0a14' },
];

export function courseSwatch(code: string, tone?: 'gold' | 'maroon'): CourseSwatch {
  if (tone === 'gold') {
    return { bar: '#8a5b00', fill: '#e8b93b', ink: '#17110e' };
  }
  if (tone === 'maroon') {
    return { bar: '#4a0a14', fill: '#7a1225', ink: '#fff' };
  }

  let hash = 0;
  for (let i = 0; i < code.length; i += 1) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }
  return COURSE_PALETTE[hash % COURSE_PALETTE.length];
}

/** One meeting placed in a day column, with lanes for overlapping runs. */
interface Slot {
  course: Course;
  meeting: Meeting;
}

function layoutDay(slots: Slot[], clashing: ReadonlySet<string>): WeekItem[] {
  const sorted = [...slots].sort(
    (a, b) => a.meeting.start - b.meeting.start || a.meeting.end - b.meeting.end,
  );

  const items: WeekItem[] = [];
  let run: WeekItem[] = [];
  /** Where each lane frees up, so a class can reuse a lane the moment it ends. */
  let laneEnds: number[] = [];
  let runEnd = -1;

  const closeRun = () => {
    /* The lane count is only known once the whole run has closed, so the run is
     * published here rather than as each class is placed. */
    for (const item of run) item.lanes = laneEnds.length;
    items.push(...run);
    run = [];
    laneEnds = [];
    runEnd = -1;
  };

  for (const slot of sorted) {
    /* A class that starts exactly when the whole run ends opens a fresh run, so
     * back-to-back classes never share a column. */
    if (run.length > 0 && slot.meeting.start >= runEnd) closeRun();

    /* Otherwise take the first lane already free at this start time, which is
     * what lets A(09:00-10:00), B(09:30-11:00) and C(10:00-11:30) fit in two
     * columns instead of three. */
    let lane = laneEnds.findIndex((end) => end <= slot.meeting.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = slot.meeting.end;
    runEnd = Math.max(runEnd, slot.meeting.end);

    run.push({
      course: slot.course,
      meeting: slot.meeting,
      lane,
      lanes: 1,
      clash: clashing.has(slot.course.id),
    });
  }
  closeRun();

  return items;
}

/**
 * The week grid for a plan. Saturday is included only when something planned
 * meets on it. Unscheduled courses are absent — they have no time to draw, and
 * the planner lists them separately instead.
 */
export function buildWeek(
  courses: Course[],
  selected: ReadonlySet<string>,
  conflicts: Map<string, Course[]>,
): Week {
  const chosen = courses.filter((course) => selected.has(course.id) && isScheduled(course));
  const clashing = new Set(conflicts.keys());
  const days = plannedDays(courses, selected);

  const built = days.map((day) => {
    const slots: Slot[] = [];
    for (const course of chosen) {
      for (const meeting of meetingsOf(course)) {
        if (meeting.days.includes(day)) slots.push({ course, meeting });
      }
    }
    return { day, items: layoutDay(slots, clashing) };
  });

  const { start, end } = getGridRange(courses, selected);
  return { days: built, start, end };
}

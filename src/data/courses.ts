export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface Meeting {
  days: Weekday[];
  /** Minutes after midnight, so schedule math is plain integer arithmetic. */
  start: number;
  end: number;
  room: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  units: number;
  section: string;
  meeting: Meeting;
}

/**
 * The standard load the planner plans against is 22 units. That is the ceiling:
 * a plan sits at or under it normally, and anything above 22 needs an overload
 * permit. Every "x / 22 units" figure, the meter fill and the "units left"
 * count derive from this one constant, so changing it here changes them all.
 */
export const STANDARD_LOAD_UNITS = 22;

/**
 * Sample catalog for the planner. Codes and titles follow the official
 * curriculum where they exist; meeting times are illustrative placeholders so
 * clashes, early classes and an overload are demonstrable.
 *
 * Computer Engineering sections are H1–H3. Lecture rooms are Gle703–Gle705;
 * laboratory rooms are Gle603–Gle606. Confirm live offerings with CIT–U
 * before enrolment.
 *
 * Overlaps baked in:
 *   CPE361 ∩ CPE363  Mon/Wed 10:00–10:30
 *   CPE463 ∩ CPE330  Tue 13:30–14:30
 */
export const courses: Course[] = [
  {
    id: 'c1',
    code: 'CPE361',
    title: 'Software Development 1',
    units: 3,
    section: 'H1',
    meeting: { days: ['Mon', 'Wed'], start: 9 * 60, end: 10 * 60 + 30, room: 'Gle703' },
  },
  {
    id: 'c2',
    code: 'CPE363',
    title: 'Software Design',
    units: 3,
    section: 'H2',
    meeting: { days: ['Mon', 'Wed'], start: 10 * 60, end: 11 * 60 + 30, room: 'Gle704' },
  },
  {
    id: 'c3',
    code: 'ES085',
    title: 'Computer Programming 2',
    units: 2,
    section: 'H2',
    meeting: { days: ['Tue', 'Thu'], start: 8 * 60, end: 9 * 60, room: 'Gle603' },
  },
  {
    id: 'c4',
    code: 'CPE463',
    title: 'Computer Architecture',
    units: 4,
    section: 'H3',
    meeting: { days: ['Tue', 'Thu'], start: 13 * 60, end: 14 * 60 + 30, room: 'Gle705' },
  },
  {
    id: 'c5',
    code: 'CPE330',
    title: 'Operating Systems for CPE',
    units: 3,
    section: 'H1',
    meeting: { days: ['Tue'], start: 13 * 60 + 30, end: 15 * 60, room: 'Gle703' },
  },
  {
    id: 'c6',
    code: 'CPE331',
    title: 'Data and Digital Communications',
    units: 3,
    section: 'H3',
    meeting: { days: ['Fri'], start: 8 * 60, end: 9 * 60 + 30, room: 'Gle704' },
  },
  {
    id: 'c7',
    code: 'CPE461',
    title: 'Embedded Systems',
    units: 4,
    section: 'H1',
    meeting: { days: ['Mon'], start: 15 * 60, end: 17 * 60, room: 'Gle605' },
  },
];

/**
 * Third Year, First Semester of the official curriculum — the eight subjects on
 * that term's row of the sheet, worth 20 lecture and 4 laboratory units.
 *
 * Codes, titles and units are the official ones, and units are the sheet's
 * unit column, not its hours column. Meeting times, rooms and
 * sections are not published on the curriculum sheet, so they are invented
 * here; they are chosen so the planner has something real to exercise, namely a
 * 24-unit term that crosses the 22-unit standard and two genuine overlaps:
 *
 *   CPE381  Wed 13:00-16:00  overlaps  CPEPE361  Mon/Wed 13:00-14:30
 *   ES038   Thu 08:00-11:00  overlaps  CPE335    Tue/Thu 09:30-11:00
 */
export const thirdYearFirstSem: Course[] = [
  {
    id: 'cpe331',
    code: 'CPE331',
    title: 'Data and Digital Communications',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Mon', 'Wed'], start: 8 * 60, end: 9 * 60 + 30, room: 'TL-301' },
  },
  {
    id: 'cpe333',
    code: 'CPE333',
    title: 'Basic Occupational Safety and Health',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Fri'], start: 13 * 60, end: 16 * 60, room: 'TL-201' },
  },
  {
    id: 'cpe335',
    code: 'CPE335',
    title: 'Feedback and Control Systems',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Tue', 'Thu'], start: 9 * 60 + 30, end: 11 * 60, room: 'TL-305' },
  },
  {
    id: 'cpe361',
    code: 'CPE361',
    title: 'Logic Circuits and Design',
    units: 4,
    section: 'CPE 3A',
    meeting: { days: ['Mon', 'Wed'], start: 10 * 60, end: 12 * 60, room: 'CPE Lab 1' },
  },
  {
    id: 'cpe363',
    code: 'CPE363',
    title: 'Software Design',
    units: 4,
    section: 'CPE 3A',
    meeting: { days: ['Tue', 'Thu'], start: 13 * 60, end: 15 * 60, room: 'CPE Lab 3' },
  },
  {
    id: 'cpe381',
    code: 'CPE381',
    title: 'Computer Engineering Drafting and Design',
    /* 3 lab hours but only 1 lab unit on the sheet — hours and units differ for
       every lab subject, which is easy to get wrong. */
    units: 1,
    section: 'CPE 3A',
    meeting: { days: ['Wed'], start: 13 * 60, end: 16 * 60, room: 'Drafting Room' },
  },
  {
    id: 'cpepe361',
    code: 'CPEPE361',
    title: 'Track Course 1',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Mon', 'Wed'], start: 13 * 60, end: 14 * 60 + 30, room: 'CPE Lab 2' },
  },
  {
    id: 'es038',
    code: 'ES038',
    title: 'Technopreneurship',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Thu'], start: 8 * 60, end: 11 * 60, room: 'TL-102' },
  },
];

export interface Catalog {
  /** Matches one entry in `ACADEMIC_TERMS`. */
  id: TermId;
  /** The real term name, taken verbatim from `ACADEMIC_TERMS`. */
  label: string;
  /** Where the data came from, shown under the selector. */
  note: string;
  /** Empty for a term the planner has no sample schedule for yet. */
  courses: Course[];
}

/** Shown next to a term that has no courses behind it. */
export const NO_SCHEDULE_HINT = 'No sample schedule yet';

/**
 * The one list of academic term names. Every label in the Term control comes
 * from here, in this order, so the selector can never drift from the real
 * calendar. Adding a term means adding a row here and giving it courses below.
 */
export const ACADEMIC_TERMS = [
  { id: 'ay2026-1s', label: '1st Semester · AY 2026-2027' },
  { id: 'ay2026-2s', label: '2nd Semester · AY 2026-2027' },
  { id: 'ay2026-summer', label: 'Summer · AY 2026-2027' },
  { id: 'ay2026-1s-3yr', label: '3rd Year · 1st Semester · AY 2026-2027' },
] as const;

export type TermId = (typeof ACADEMIC_TERMS)[number]['id'];

/** Which term each course set belongs to. Anything absent has no schedule. */
const SCHEDULES: Partial<Record<TermId, { note: string; courses: Course[] }>> = {
  'ay2026-1s': {
    note: 'Sample schedule for the current term, from the final lecture deck.',
    courses,
  },
  'ay2026-1s-3yr': {
    note: 'Official curriculum term. Meeting times and rooms are illustrative.',
    courses: thirdYearFirstSem,
  },
};

/**
 * The planner shows one term at a time. The list is built from `ACADEMIC_TERMS`
 * so terms without a schedule still appear, disabled, instead of vanishing.
 */
export const catalogs: Catalog[] = ACADEMIC_TERMS.map((term) => {
  const schedule = SCHEDULES[term.id];
  return {
    id: term.id,
    label: term.label,
    note: schedule ? schedule.note : NO_SCHEDULE_HINT,
    courses: schedule ? schedule.courses : [],
  };
});

/** Every course across every catalog, for the server page to render cards for. */
export const allCatalogCourses: Course[] = catalogs.flatMap((catalog) => catalog.courses);

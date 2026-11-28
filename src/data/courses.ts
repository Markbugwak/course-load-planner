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
 * A regular semester load at CIT–U is 18 units. Anything above that needs an
 * overload permit, which is why the planner treats 18 as the line to watch.
 */
export const STANDARD_LOAD_UNITS = 18;

/**
 * The four courses are the exact `id` / `code` / `title` / `units` set from the
 * final slide of the JS-to-Next.js lecture deck (Slide N, "2-File Next.js
 * Challenge"). Section, room and meeting times are illustrative placeholders —
 * they are not the real CIT–U offering — but they make the schedule features
 * demonstrable.
 */
export const courses: Course[] = [
  {
    id: 'c1',
    code: 'CPEPE361',
    title: 'Software Dev 1',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Mon', 'Wed'], start: 9 * 60, end: 10 * 60 + 30, room: 'TL-402' },
  },
  {
    id: 'c2',
    code: 'CPE363',
    title: 'Software Design',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Mon', 'Wed'], start: 10 * 60, end: 11 * 60 + 30, room: 'TL-405' },
  },
  {
    id: 'c3',
    code: 'ES085',
    title: 'Computer Prog 2',
    units: 2,
    section: 'CPE 2B',
    meeting: { days: ['Tue', 'Thu'], start: 8 * 60, end: 9 * 60, room: 'CPE Lab 2' },
  },
  {
    id: 'c4',
    code: 'CPE463',
    title: 'Computer Arch',
    units: 4,
    section: 'CPE 3A',
    meeting: { days: ['Tue', 'Thu'], start: 13 * 60, end: 14 * 60 + 30, room: 'TL-301' },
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
 * 24-unit term that crosses the 18-unit standard and two genuine overlaps:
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
  id: string;
  label: string;
  /** Where the data came from, shown under the selector. */
  note: string;
  courses: Course[];
}

/**
 * The planner shows one catalog at a time. The lab set is first and is the
 * default, so the page renders the four cards the exam asks for; the real
 * curriculum term is there for testing against a load that actually exceeds the
 * standard.
 */
export const catalogs: Catalog[] = [
  {
    id: 'lab',
    label: 'Finals lab set',
    note: 'The four courses from the final lecture slide.',
    courses,
  },
  {
    id: '3-1',
    label: '3rd Year · 1st Semester',
    note: 'Official curriculum term. Meeting times and rooms are illustrative.',
    courses: thirdYearFirstSem,
  },
];

/** Every course across every catalog, for the server page to render cards for. */
export const allCatalogCourses: Course[] = catalogs.flatMap((catalog) => catalog.courses);

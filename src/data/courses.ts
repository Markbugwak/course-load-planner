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
 * Sample catalog for the planner. Codes and titles follow the official
 * curriculum where they exist; meeting times, rooms and sections are
 * illustrative placeholders so clashes, early classes and an overload are
 * demonstrable. Confirm live offerings with CIT–U before enrolment.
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
    title: 'Computer Programming 2',
    units: 2,
    section: 'CPE 2B',
    meeting: { days: ['Tue', 'Thu'], start: 8 * 60, end: 9 * 60, room: 'CPE Lab 2' },
  },
  {
    id: 'c4',
    code: 'CPE463',
    title: 'Computer Architecture',
    units: 4,
    section: 'CPE 3A',
    meeting: { days: ['Tue', 'Thu'], start: 13 * 60, end: 14 * 60 + 30, room: 'TL-301' },
  },
  {
    id: 'c5',
    code: 'CPE330',
    title: 'Operating Systems for CPE',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Tue'], start: 13 * 60 + 30, end: 15 * 60, room: 'TL-210' },
  },
  {
    id: 'c6',
    code: 'CPE331',
    title: 'Data and Digital Communications',
    units: 3,
    section: 'CPE 3A',
    meeting: { days: ['Fri'], start: 8 * 60, end: 9 * 60 + 30, room: 'TL-108' },
  },
  {
    id: 'c7',
    code: 'CPE461',
    title: 'Embedded Systems',
    units: 4,
    section: 'CPE 4A',
    meeting: { days: ['Mon'], start: 15 * 60, end: 17 * 60, room: 'CPE Lab 1' },
  },
];

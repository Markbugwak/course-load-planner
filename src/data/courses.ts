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

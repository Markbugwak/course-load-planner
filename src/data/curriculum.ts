/**
 * Official CIT–U BS Computer Engineering curriculum, AY 2018–2019.
 * College of Engineering and Architecture.
 *
 * Transcribed from the university's curriculum sheet. Every term's unit totals
 * below are asserted against the totals printed on that sheet by
 * `scripts/check.mjs`, so a transcription slip fails the test run rather than
 * reaching the UI.
 *
 * In this curriculum lecture/lab hours and lecture/lab units are the same
 * number for every subject, so a single pair of fields carries both.
 */

export type Term = 'First Semester' | 'Second Semester' | 'Summer';

export interface CurriculumCourse {
  code: string;
  title: string;
  /** Lecture units (and lecture hours). */
  lec: number;
  /** Laboratory units (and laboratory hours). */
  lab: number;
  /** Subject codes that must be passed first. */
  prereq: string[];
  /** Subject codes taken alongside. */
  coreq: string[];
}

export interface CurriculumTerm {
  year: number;
  term: Term;
  courses: CurriculumCourse[];
}

export interface TermUnits {
  lec: number;
  lab: number;
  total: number;
}

export const CURRICULUM_YEAR = '2018 - 2019';
export const CURRICULUM_COLLEGE = 'College of Engineering and Architecture';
export const CURRICULUM_DEGREE = 'Bachelor of Science in Computer Engineering';

/** Totals exactly as printed on the curriculum sheet. */
export const CURRICULUM_TOTAL: TermUnits = { lec: 162, lab: 31, total: 193 };

export const curriculum: CurriculumTerm[] = [
  {
    year: 1,
    term: 'First Semester',
    courses: [
      { code: 'CPE131', title: 'Computer Engineering as a Discipline', lec: 1, lab: 0, prereq: [], coreq: [] },
      { code: 'CPE161', title: 'Programming Logic and Design 1', lec: 2, lab: 1, prereq: [], coreq: [] },
      { code: 'CHEM131', title: 'Chemistry for Engineers (Lec)', lec: 3, lab: 0, prereq: [], coreq: ['CHEM181'] },
      { code: 'CHEM181', title: 'Chemistry for Engineers (Lab)', lec: 0, lab: 1, prereq: [], coreq: ['CHEM131'] },
      { code: 'MATH031', title: 'Mathematics in the Modern World', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'MATH137', title: 'Engineering Calculus 1', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'NSTP111', title: 'National Service Training Program 1', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'PE103', title: 'Movement Enhancement / PATHFit 1 - Movement Competency Training', lec: 2, lab: 0, prereq: [], coreq: [] },
      { code: 'PSYCH031', title: 'Understanding the Self', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'STS031', title: 'Science, Technology and Society', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
  {
    year: 1,
    term: 'Second Semester',
    courses: [
      { code: 'CPE132', title: 'Discrete Mathematics', lec: 3, lab: 0, prereq: ['MATH137'], coreq: [] },
      { code: 'CPE162', title: 'Programming Logic and Design 2', lec: 2, lab: 1, prereq: ['CPE161'], coreq: [] },
      { code: 'ENGL031', title: 'Purposive Communication', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'MATH138', title: 'Engineering Calculus 2', lec: 3, lab: 0, prereq: ['MATH137'], coreq: ['PHYS132', 'PHYS182'] },
      { code: 'NSTP112', title: 'National Service Training Program 2', lec: 3, lab: 0, prereq: ['NSTP111'], coreq: [] },
      { code: 'PE104', title: 'Fitness Exercises / PATHFit 2 - Exercise-based Fitness Activities', lec: 2, lab: 0, prereq: ['PE103'], coreq: [] },
      { code: 'PHYS132', title: 'Physics for Engineers (Lec)', lec: 3, lab: 0, prereq: ['MATH137'], coreq: ['MATH138', 'PHYS182'] },
      { code: 'PHYS182', title: 'Physics for Engineers (Lab)', lec: 0, lab: 1, prereq: ['MATH137'], coreq: ['MATH138', 'PHYS132'] },
      { code: 'SOCSCI032', title: 'The Contemporary World', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
  {
    year: 2,
    term: 'First Semester',
    courses: [
      { code: 'CPE261', title: 'Object Oriented Programming 1 for CPE', lec: 2, lab: 1, prereq: ['CPE162'], coreq: [] },
      { code: 'EE231A', title: 'Fundamentals of Electrical Circuits (Lec)', lec: 3, lab: 0, prereq: ['PHYS132'], coreq: [] },
      { code: 'EE281A', title: 'Fundamentals of Electrical Circuits (Lab)', lec: 0, lab: 1, prereq: ['PHYS132'], coreq: [] },
      { code: 'ES031', title: 'Engineering Data Analysis', lec: 3, lab: 0, prereq: ['MATH137'], coreq: [] },
      { code: 'GE-CPE1', title: 'General Education Elective 1', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'HUM031', title: 'Art Appreciation', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'MATH237', title: 'Differential Equations', lec: 3, lab: 0, prereq: ['MATH138'], coreq: [] },
      { code: 'PE205', title: 'PATHFit 3 - Menu of Sports, Dance, Recreation and Martial Arts, Group Exercise, Outdoor and Adventure Activities', lec: 2, lab: 0, prereq: ['PE103'], coreq: [] },
      { code: 'PHILO031', title: 'Ethics', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
  {
    year: 2,
    term: 'Second Semester',
    courses: [
      { code: 'CPE232', title: 'Numerical Methods', lec: 3, lab: 0, prereq: ['MATH237'], coreq: [] },
      { code: 'CPE234', title: 'Advanced Engineering Mathematics for CPE', lec: 3, lab: 0, prereq: ['MATH237'], coreq: [] },
      { code: 'CPE262', title: 'Object Oriented Programming 2 for CPE', lec: 1, lab: 1, prereq: ['CPE261'], coreq: [] },
      { code: 'CPE264', title: 'Data Structures and Algorithm for CPE', lec: 2, lab: 2, prereq: ['CPE261'], coreq: [] },
      { code: 'ECE254', title: 'Fundamentals of Electronic Circuits (Lec)', lec: 3, lab: 0, prereq: ['EE231A'], coreq: [] },
      { code: 'ECE204', title: 'Fundamentals of Electronic Circuits / Basic Electronics (Lab)', lec: 0, lab: 1, prereq: ['EE281A'], coreq: [] },
      { code: 'ES083', title: 'Computer Aided Design and Drafting', lec: 0, lab: 1, prereq: [], coreq: [] },
      { code: 'GE-CPE2', title: 'General Education Elective 2', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'PE206', title: 'PATHFit 4 - Menu of Sports, Dance, Recreation and Martial Arts, Group Exercise, Outdoor and Adventure Activities', lec: 2, lab: 0, prereq: ['PE103'], coreq: [] },
    ],
  },
  {
    year: 2,
    term: 'Summer',
    courses: [
      { code: 'CPE330', title: 'Operating Systems for CPE', lec: 3, lab: 0, prereq: ['CPE264'], coreq: [] },
      { code: 'CPE340', title: 'Modern Systems Analysis and Design', lec: 2, lab: 1, prereq: ['CPE261'], coreq: [] },
    ],
  },
  {
    year: 3,
    term: 'First Semester',
    courses: [
      { code: 'CPE331', title: 'Data and Digital Communications', lec: 3, lab: 0, prereq: ['ECE204', 'ECE254'], coreq: [] },
      { code: 'CPE333', title: 'Basic Occupational Safety and Health', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'CPE335', title: 'Feedback and Control Systems', lec: 3, lab: 0, prereq: ['CPE234', 'EE231A', 'EE281A'], coreq: [] },
      { code: 'CPE361', title: 'Logic Circuits and Design', lec: 3, lab: 1, prereq: ['ECE204', 'ECE254'], coreq: [] },
      { code: 'CPE363', title: 'Software Design', lec: 3, lab: 1, prereq: ['CPE264'], coreq: [] },
      { code: 'CPE381', title: 'Computer Engineering Drafting and Design', lec: 0, lab: 1, prereq: ['ECE204', 'ECE254'], coreq: [] },
      { code: 'CPEPE361', title: 'Track Course 1', lec: 2, lab: 1, prereq: ['CPE262', 'CPE264'], coreq: [] },
      { code: 'ES038', title: 'Technopreneurship', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
  {
    year: 3,
    term: 'Second Semester',
    courses: [
      { code: 'CPE334', title: 'Methods of Research', lec: 3, lab: 0, prereq: ['CPE361', 'ENGL031', 'ES031'], coreq: [] },
      { code: 'CPE336', title: 'CPE Laws and Professional Practice', lec: 2, lab: 0, prereq: [], coreq: [] },
      { code: 'CPE364', title: 'Computer Networks and Security', lec: 3, lab: 1, prereq: ['CPE331'], coreq: [] },
      { code: 'CPE366', title: 'Microprocessors', lec: 3, lab: 1, prereq: ['CPE361'], coreq: [] },
      { code: 'CPE368', title: 'Fundamentals of Mixed Signals and Sensors', lec: 3, lab: 1, prereq: ['CPE162', 'CPE361', 'ECE254'], coreq: [] },
      { code: 'CPE382', title: 'Introduction to HDL', lec: 0, lab: 1, prereq: ['CPE162', 'CPE361', 'ECE254'], coreq: [] },
      { code: 'CPEPE362', title: 'Track Course 2', lec: 2, lab: 1, prereq: ['CPEPE361'], coreq: [] },
      { code: 'GE-CPE3', title: 'General Education Elective 3', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
  {
    year: 3,
    term: 'Summer',
    courses: [
      { code: 'CPE460', title: 'On the Job Training (240 Hours)', lec: 6, lab: 0, prereq: ['CPE340', 'CPE366'], coreq: [] },
    ],
  },
  {
    year: 4,
    term: 'First Semester',
    courses: [
      { code: 'CPE461', title: 'Embedded Systems', lec: 3, lab: 1, prereq: ['CPE366'], coreq: [] },
      { code: 'CPE463', title: 'Computer Architecture and Organization', lec: 3, lab: 1, prereq: ['CPE366'], coreq: [] },
      { code: 'CPE465', title: 'Digital Signal Processing', lec: 3, lab: 1, prereq: ['CPE335'], coreq: [] },
      { code: 'CPE481', title: 'CPE Practice and Design 1', lec: 0, lab: 2, prereq: ['CPE334', 'CPE366'], coreq: [] },
      { code: 'CPECC481', title: 'CPE Comprehensive Evaluation Course 1', lec: 0, lab: 1, prereq: ['Fourth Year standing'], coreq: [] },
      { code: 'CPEPE463', title: 'Track Course 3', lec: 2, lab: 1, prereq: ['CPEPE362'], coreq: [] },
      { code: 'ES032', title: 'Engineering Economics', lec: 3, lab: 0, prereq: ['ES031'], coreq: [] },
    ],
  },
  {
    year: 4,
    term: 'Second Semester',
    courses: [
      { code: 'CPE432', title: 'Emerging Technologies in CPE', lec: 3, lab: 0, prereq: ['CPE363'], coreq: [] },
      { code: 'CPE462', title: 'CPE Practice and Design 2', lec: 2, lab: 2, prereq: ['CPE481'], coreq: [] },
      { code: 'CPE482', title: 'Seminars and Field Trips', lec: 0, lab: 1, prereq: ['CPE481'], coreq: [] },
      { code: 'ES034', title: 'Engineering Management', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'RIZAL031', title: 'The Life and Works of Rizal', lec: 3, lab: 0, prereq: [], coreq: [] },
      { code: 'SOCSCI031', title: 'Readings in Philippine History', lec: 3, lab: 0, prereq: [], coreq: [] },
    ],
  },
];

/** Elective slots and the subjects that may fill them, per the sheet's list. */
export interface ElectiveSlot {
  slot: string;
  options: { code: string; title: string }[];
}

export const electives: ElectiveSlot[] = [
  {
    slot: 'Track Course 1 (CPEPE361)',
    options: [
      { code: 'CPEPE361/SD', title: 'Software Development 1' },
      { code: 'CPEPE361/REG', title: 'Track Course 1' },
      { code: 'CPEPE361/ES', title: 'Embedded Systems 1' },
    ],
  },
  {
    slot: 'Track Course 2 (CPEPE362)',
    options: [
      { code: 'CPEPE362/ES', title: 'Embedded Systems 2' },
      { code: 'CPEPE362/SD', title: 'Software Development 2' },
    ],
  },
  {
    slot: 'Track Course 3 (CPEPE463)',
    options: [
      { code: 'CPEPE463/SD', title: 'Software Development 3' },
      { code: 'CPEPE463/ES', title: 'Embedded Systems 3' },
    ],
  },
  { slot: 'General Education Elective 1', options: [{ code: 'ENGL014', title: 'Technical Writing' }] },
  { slot: 'General Education Elective 2', options: [{ code: 'SSP031', title: 'Creative Thinking Tools' }] },
  { slot: 'General Education Elective 3', options: [{ code: 'ES036', title: 'Environmental Science and Engineering' }] },
];

export function termUnits(term: CurriculumTerm): TermUnits {
  let lec = 0;
  let lab = 0;
  for (const course of term.courses) {
    lec += course.lec;
    lab += course.lab;
  }
  return { lec, lab, total: lec + lab };
}

export function curriculumUnits(): TermUnits {
  return curriculum.reduce(
    (acc, term) => {
      const { lec, lab } = termUnits(term);
      return { lec: acc.lec + lec, lab: acc.lab + lab, total: acc.total + lec + lab };
    },
    { lec: 0, lab: 0, total: 0 },
  );
}

/** Every subject code in the curriculum, in curriculum order. */
export const allCurriculumCodes: string[] = curriculum.flatMap((term) =>
  term.courses.map((course) => course.code),
);

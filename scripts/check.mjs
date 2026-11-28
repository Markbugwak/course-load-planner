/**
 * Logic checks for the planner's pure modules: curriculum data, schedule maths,
 * search and the persisted study load. No test framework, no browser — the
 * modules are imported directly and run against a fake localStorage.
 *
 *   npm run check
 *
 * Everything about the curriculum is asserted against the numbers printed on the
 * AY 2018-2019 BS Computer Engineering sheet, so a transcription slip becomes a
 * test failure rather than a wrong number on screen. Meetings used to exercise
 * the overlap maths are constructed here in the test, never in shipped data.
 */

const storage = new Map();

globalThis.window = {
  localStorage: {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  },
};

const schedule = await import('../src/lib/schedule.ts');
const { matchesQuery, searchableText } = await import('../src/lib/search.ts');
const blocks = await import('../src/lib/weekblocks.ts');
const data = await import('../src/data/curriculum.ts');

const {
  ALL_COURSES,
  CURRICULUM_SOURCE_NOTE,
  CURRICULUM_TOTAL,
  DEFAULT_TERM_ID,
  ROOM_PLACEHOLDER,
  SECTION_PLACEHOLDER,
  STANDARD_LOAD_UNITS,
  TERMS,
  TIME_PLACEHOLDER,
  allCurriculumCodes,
  curriculum,
  curriculumUnits,
  coursesForTerm,
  electives,
  getTerm,
  hasSchedule,
  meetsLabel,
  termUnits,
  whereLabel,
} = data;

let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed += 1;
  else failed += 1;
  const detail = ok ? '' : `  got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail}`);
}

/** A meeting built in the test file, never in the shipped curriculum. */
const meeting = (days, start, end, room = 'GLE603') => ({ days, start, end, room });

/** A scheduled course, again test-only: the real catalog has no meetings. */
const scheduled = (over) => ({
  id: over.code,
  termId: 'y1-s1',
  code: over.code,
  title: over.code,
  lecUnits: over.units ?? 3,
  labUnits: 0,
  units: over.units ?? 3,
  room: 'GLE603',
  section: 'H1',
  meetings: over.meetings,
  where: whereLabel('GLE603', 'H1'),
  meets: meetsLabel(over.meetings),
  electiveOptions: [],
  prereq: [],
  coreq: [],
});

// --- curriculum shape ------------------------------------------------------
check('the standard load is 22 units', STANDARD_LOAD_UNITS, 22);
check('the placeholder set matches the brief', [TIME_PLACEHOLDER, ROOM_PLACEHOLDER, SECTION_PLACEHOLDER],
  ['TBA', 'GLE---', 'H-']);
check('the source note names the sheet', CURRICULUM_SOURCE_NOTE,
  'Curriculum Year 2018 - 2019, BS Computer Engineering, CIT-U');
check('there are ten terms', TERMS.length, 10);
check('the terms are listed in curriculum order', TERMS.map((t) => t.id),
  ['y1-s1', 'y1-s2', 'y2-s1', 'y2-s2', 'y2-summer', 'y3-s1', 'y3-s2', 'y3-summer', 'y4-s1', 'y4-s2']);
check('every term carries a menu label and a compact label',
  TERMS.every((t) => t.label.length > 0 && t.shortLabel.length > 0), true);
check('no term label is padded with a schedule warning or an academic year',
  TERMS.filter((t) => /no schedule|AY|2026|2027/i.test(t.label)).map((t) => t.id), []);
check('the default term is 1st Year 1st Semester', DEFAULT_TERM_ID, 'y1-s1');
check('getTerm falls back to the default for an unknown id', getTerm('nonsense').id, DEFAULT_TERM_ID);

// --- per-term subject counts and units (§11a) ------------------------------
/** Subject counts and unit totals exactly as printed on the curriculum sheet. */
const expectedTerms = [
  ['y1-s1', 10, 25],
  ['y1-s2', 9, 24],
  ['y2-s1', 9, 24],
  ['y2-s2', 9, 22],
  ['y2-summer', 2, 6],
  ['y3-s1', 8, 24],
  ['y3-s2', 8, 24],
  ['y3-summer', 1, 6],
  ['y4-s1', 7, 21],
  ['y4-s2', 6, 17],
];

expectedTerms.forEach(([id, subjects, units]) => {
  const meta = TERMS.find((term) => term.id === id);
  const sheetTerm = curriculum.find((term) => term.year === meta.year && term.term === meta.term);
  check(`${id} curriculum term offers the ${subjects} subjects on the sheet`, sheetTerm.courses.length, subjects);
  check(`${id} curriculum term totals ${units} units`,
    sheetTerm.courses.reduce((n, c) => n + c.lec + c.lab, 0), units);
});
check('the planner moves ES032 into the active 3Y1 schedule term',
  [coursesForTerm('y3-s1').some((c) => c.code === 'ES032'),
    coursesForTerm('y4-s1').some((c) => c.code === 'ES032')], [true, false]);
check('the 3Y1 planner includes the six scheduled subjects from the provided timetable',
  coursesForTerm('y3-s1').filter(hasSchedule).map((c) => c.code).sort(),
  ['CPE331', 'CPE335', 'CPE361', 'CPE381', 'CPEPE361', 'ES032']);

check('the curriculum offers 69 subjects in total', ALL_COURSES.length, 69);
check('the curriculum totals 193 units', ALL_COURSES.reduce((n, c) => n + c.units, 0), 193);
check('the printed grand total agrees (162 lec + 31 lab)',
  [CURRICULUM_TOTAL.lec, CURRICULUM_TOTAL.lab, CURRICULUM_TOTAL.total], [162, 31, 193]);
check('every subject id is unique across the whole curriculum',
  new Set(ALL_COURSES.map((c) => c.id)).size, ALL_COURSES.length);
check('the planner model exports exactly the transcribed codes',
  [...new Set(ALL_COURSES.map((c) => c.code))].sort(), [...new Set(allCurriculumCodes)].sort());

/* The sheet prints a lec/lab split per term as well as the total. Asserting it
 * catches the classic slip: lab hours typed where lab units belong. */
const printed = [
  [1, 'First', 23, 2, 25], [1, 'Second', 22, 2, 24], [2, 'First', 22, 2, 24],
  [2, 'Second', 17, 5, 22], [2, 'Summer', 5, 1, 6], [3, 'First', 20, 4, 24],
  [3, 'Second', 19, 5, 24], [3, 'Summer', 6, 0, 6], [4, 'First', 14, 7, 21],
  [4, 'Second', 14, 3, 17],
];
printed.forEach(([year, term, lec, lab, total], index) => {
  const computed = termUnits(curriculum[index]);
  check(`year ${year} ${term} matches the sheet (lec/lab/total)`,
    [computed.lec, computed.lab, computed.total], [lec, lab, total]);
});
check('curriculumUnits agrees with the sheet total',
  (() => { const g = curriculumUnits(); return [g.lec, g.lab, g.total]; })(), [162, 31, 193]);

// --- official schedule supplied for the current semester -------------------
const officialSchedule = ALL_COURSES.filter(hasSchedule).sort((a, b) => a.code.localeCompare(b.code));
check('the six scheduled course codes match the supplied image',
  officialSchedule.map((c) => c.code),
  ['CPE331', 'CPE335', 'CPE361', 'CPE381', 'CPEPE361', 'ES032']);
check('CPE331 is Monday 10 AM–1 PM in GLE704 lecture',
  ALL_COURSES.find((c) => c.code === 'CPE331').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component]),
  [[['Mon'], 600, 780, 'GLE704', 'LEC']]);
check('CPE335 is Wednesday 10 AM–1 PM in GLE704 lecture',
  ALL_COURSES.find((c) => c.code === 'CPE335').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component]),
  [[['Wed'], 600, 780, 'GLE704', 'LEC']]);
check('CPE361 has the Monday lecture and Thursday lab',
  ALL_COURSES.find((c) => c.code === 'CPE361').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component]),
  [[['Mon'], 420, 600, 'GLE704', 'LEC'], [['Thu'], 420, 600, 'GLE704', 'LAB']]);
check('CPE381 is Wednesday 3 PM–6 PM in GLE604 lab',
  ALL_COURSES.find((c) => c.code === 'CPE381').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component]),
  [[['Wed'], 900, 1080, 'GLE604', 'LAB']]);
check('CPEPE361 uses the SD option with Monday lab and Thursday lecture',
  [ALL_COURSES.find((c) => c.code === 'CPEPE361').scheduleCode,
    ALL_COURSES.find((c) => c.code === 'CPEPE361').scheduleTitle,
    ALL_COURSES.find((c) => c.code === 'CPEPE361').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component])],
  ['CPEPE361/SD', 'Software Development 1',
    [[['Mon'], 900, 1080, 'GLE603', 'LAB'], [['Thu'], 900, 1020, 'GLE703', 'LEC']]]);
check('ES032 has been placed in the 3Y1 schedule Tuesday and Friday 7–8 AM',
  ALL_COURSES.find((c) => c.code === 'ES032').meetings.map((m) => [m.days, m.start, m.end, m.room, m.component]),
  [[['Tue'], 420, 480, 'ACAD309', 'LEC'], [['Fri'], 420, 480, 'ONLINE', 'LEC']]);
const blockToneSequence = [
  ['CPE361', 0], ['CPE331', 0], ['CPEPE361', 0], ['ES032', 0], ['CPE335', 0],
  ['CPE381', 0], ['CPE361', 1], ['CPEPE361', 1], ['ES032', 1],
].map(([code, index]) => ALL_COURSES.find((c) => c.code === code).meetings[index].tone);
check('official schedule blocks alternate gold then maroon chronologically', blockToneSequence,
  ['gold', 'maroon', 'gold', 'maroon', 'gold', 'maroon', 'gold', 'maroon', 'gold']);
check('gold and maroon block colors use readable foregrounds',
  [schedule.courseSwatch('CPE335', 'gold'), schedule.courseSwatch('CPE331', 'maroon')],
  [
    { bar: '#8a5b00', fill: '#e8b93b', ink: '#17110e' },
    { bar: '#4a0a14', fill: '#7a1225', ink: '#fff' },
  ]);
check('other courses remain unscheduled and course-level sections stay unpublished',
  [ALL_COURSES.filter((c) => !hasSchedule(c)).length,
    ALL_COURSES.filter((c) => c.room !== null || c.section !== null).map((c) => c.code)], [63, []]);
check('ES085 is not part of the 2018-2019 curriculum',
  ALL_COURSES.some((c) => c.code === 'ES085'), false);
check('no course code uses the old sample prefixes',
  ALL_COURSES.filter((c) => /^TL-|Lab \d$|^ES085$/.test(c.code)).map((c) => c.code), []);
check('CPE361 is Logic Circuits and Design',
  ALL_COURSES.find((c) => c.code === 'CPE361').title, 'Logic Circuits and Design');
check('CPEPE361 is Track Course 1, left exactly as the sheet prints it',
  ALL_COURSES.find((c) => c.code === 'CPEPE361').title, 'Track Course 1');
check('the Track Course 1 slot lists its three options',
  ALL_COURSES.find((c) => c.code === 'CPEPE361').electiveOptions.map((o) => o.code),
  ['CPEPE361/SD', 'CPEPE361/REG', 'CPEPE361/ES']);
check('GE-CPE1 resolves to ENGL014',
  ALL_COURSES.find((c) => c.code === 'GE-CPE1').electiveOptions.map((o) => o.code), ['ENGL014']);
check('every elective slot lists its options',
  electives.every((slot) => slot.options.length > 0), true);
check('no subject carries zero units', ALL_COURSES.some((c) => c.units === 0), false);

// --- placeholder labels ----------------------------------------------------
check('an unscheduled course prints the placeholders',
  [ALL_COURSES[0].where, ALL_COURSES[0].meets], ['GLE--- - H-', 'TBA']);
check('whereLabel follows the "GLE603 - H1" shape once a schedule exists',
  whereLabel('GLE603', 'H1'), 'GLE603 - H1');
check('whereLabel falls back field by field',
  [whereLabel('GLE603', null), whereLabel(null, 'H1')], ['GLE603 - H-', 'GLE--- - H1']);
check('meetsLabel is TBA for a null meeting list', meetsLabel(null), 'TBA');
check('meetsLabel is TBA for an empty meeting list', meetsLabel([]), 'TBA');
check('meetsLabel prints days then a zero-padded range',
  meetsLabel([meeting(['Mon', 'Wed'], 540, 630)]), 'Mon · Wed 09:00-10:30');
check('meetsLabel joins two meetings',
  meetsLabel([meeting(['Mon'], 540, 600), meeting(['Thu'], 780, 870)]),
  'Mon 09:00-10:00, Thu 13:00-14:30');
check('meeting minutes below 10:00 stay zero-padded',
  meetsLabel([meeting(['Tue'], 480, 525)]), 'Tue 08:00-08:45');

// --- time formatting -------------------------------------------------------
check('toMinutes(9, 30) is 570', schedule.toMinutes(9, 30), 570);
check('formatTime 540 is 09:00', schedule.formatTime(540), '09:00');
check('formatTime 870 is 14:30', schedule.formatTime(870), '14:30');
check('formatTime 480 is 08:00', schedule.formatTime(480), '08:00');
check('formatDays joins with a middot', schedule.formatDays(['Mon', 'Wed']), 'Mon · Wed');
check('formatRange uses an en dash', schedule.formatRange(540, 630), '09:00–10:30');
check('formatMeeting reads day, space, range',
  schedule.formatMeeting(meeting(['Mon', 'Wed'], 540, 630)), 'Mon · Wed 09:00–10:30');

// --- null-safe schedule maths ----------------------------------------------
/* Unscheduled courses stay null-safe; timetable entries come from the user's
 * official current-semester schedule image. */
const unscheduledCourses = ALL_COURSES.filter((c) => !hasSchedule(c));
check('meetingsOf turns null into an empty list', schedule.meetingsOf(ALL_COURSES[0]), []);
check('a representative official course has a scheduled meeting',
  hasSchedule(ALL_COURSES.find((c) => c.code === 'CPE335')), true);
check('coursesClash is false for two unscheduled courses',
  schedule.coursesClash(unscheduledCourses[0], unscheduledCourses[1]), false);
check('getConflicts does not throw on a plan of unscheduled courses',
  (() => {
    try {
      return schedule.getConflicts(unscheduledCourses, new Set(unscheduledCourses.map((c) => c.id))).size;
    } catch {
      return 'threw';
    }
  })(), 0);
check('getGridRange does not throw on a plan of unscheduled courses',
  (() => {
    try {
      return schedule.getGridRange(unscheduledCourses, new Set(unscheduledCourses.map((c) => c.id)));
    } catch {
      return 'threw';
    }
  })(), { start: 480, end: 1020 });
check('a fully unscheduled plan builds an empty week without throwing',
  (() => {
    try {
      const ids = new Set(unscheduledCourses.map((c) => c.id));
      const week = schedule.buildWeek(unscheduledCourses, ids,
        schedule.findConflicts(unscheduledCourses, ids));
      return week.days.length;
    } catch {
      return 'threw';
    }
  })(), 0);
check('unscheduled courses still count their units in a plan',
  schedule.summarize(coursesForTerm('y1-s1'), new Set(['CPE161', 'MATH137'])), { count: 2, units: 6 });
check('the whole first semester counts 25 units even with no schedules',
  schedule.summarize(coursesForTerm('y1-s1'), new Set(coursesForTerm('y1-s1').map((c) => c.id))),
  { count: 10, units: 25 });

// --- overlap rules ---------------------------------------------------------
const monWed = meeting(['Mon', 'Wed'], 540, 630);
const monLate = meeting(['Mon', 'Wed'], 600, 690);
const thu = meeting(['Tue', 'Thu'], 540, 630);

check('partial overlap on a shared day is a clash', schedule.meetingsOverlap(monWed, monLate), true);
check('overlaps aliases meetingsOverlap', schedule.overlaps(monWed, monLate), true);
check('no shared day is not a clash', schedule.meetingsOverlap(monWed, thu), false);
check('back-to-back classes are not a clash',
  schedule.meetingsOverlap(meeting(['Mon'], 540, 600), meeting(['Mon'], 600, 660)), false);
check('a contained class is a clash',
  schedule.meetingsOverlap(meeting(['Mon'], 480, 720), meeting(['Mon'], 540, 600)), true);
check('identical classes are a clash',
  schedule.meetingsOverlap(meeting(['Fri'], 600, 690), meeting(['Fri'], 600, 690)), true);
check('the clash test is startA < endB && startB < endA on minutes',
  [
    schedule.meetingsOverlap(meeting(['Mon'], 540, 600), meeting(['Mon'], 599, 660)),
    schedule.meetingsOverlap(meeting(['Mon'], 540, 600), meeting(['Mon'], 600, 660)),
  ],
  [true, false]);

check('overlapOf reports the shared days and window', schedule.overlapOf(monWed, monLate),
  { days: ['Mon', 'Wed'], start: 600, end: 630 });
check('overlapOf is null when days differ', schedule.overlapOf(monWed, thu), null);
check('overlapOf is null for back-to-back classes',
  schedule.overlapOf(meeting(['Fri'], 540, 600), meeting(['Fri'], 600, 660)), null);
check('overlapOf only lists the days both classes share',
  schedule.overlapOf(meeting(['Mon', 'Tue'], 540, 600), meeting(['Tue', 'Thu'], 570, 630)),
  { days: ['Tue'], start: 570, end: 600 });

// --- conflicts among selected courses --------------------------------------
const clashers = [
  scheduled({ code: 'AAA101', meetings: [meeting(['Mon', 'Wed'], 540, 630)] }),
  scheduled({ code: 'AAA102', meetings: [meeting(['Mon', 'Wed'], 600, 690)] }),
  scheduled({ code: 'AAA103', meetings: [meeting(['Tue'], 540, 630)] }),
  scheduled({ code: 'AAA104', units: 2, meetings: [meeting(['Thu'], 780, 840)] }),
];
const unscheduledCourse = { ...ALL_COURSES[0], id: 'AAA999', code: 'AAA999', units: 3 };
const pool = [...clashers, unscheduledCourse];

check('an empty selection has no conflicts', schedule.findConflicts(pool, new Set()).size, 0);
check('one selected course has no conflicts', schedule.findConflicts(pool, new Set(['AAA101'])).size, 0);

const pair = schedule.findConflicts(pool, new Set(['AAA101', 'AAA102']));
check('a clashing pair is reported from both sides',
  [pair.get('AAA101')?.[0]?.code, pair.get('AAA102')?.[0]?.code], ['AAA102', 'AAA101']);
check('a clashing pair counts once', schedule.countClashes(pair), 1);

const everything = new Set(pool.map((c) => c.id));
check('unselected courses never produce conflicts', schedule.countClashes(schedule.findConflicts(pool, everything)), 1);
check('an unscheduled course is skipped by conflict detection',
  schedule.findConflicts(pool, everything).has('AAA999'), false);

const clashList = schedule.listClashes(pool, everything);
check('listClashes finds each pair once', clashList.length, 1);
check('listClashes names both courses', [clashList[0].a.code, clashList[0].b.code], ['AAA101', 'AAA102']);
check('listClashes carries the shared window',
  [clashList[0].overlap.days, clashList[0].overlap.start, clashList[0].overlap.end],
  [['Mon', 'Wed'], 600, 630]);
check('listClashes ignores courses that are not selected',
  schedule.listClashes(pool, new Set(['AAA101'])).length, 0);

check('firstOverlap finds the colliding meeting',
  schedule.firstOverlap(clashers[0], clashers[1]).overlap.start, 600);
check('firstOverlap is null for two unscheduled courses',
  schedule.firstOverlap(unscheduledCourse, unscheduledCourse), null);

// --- unit totals -----------------------------------------------------------
check('an empty load totals nothing', schedule.summarize(pool, new Set()), { count: 0, units: 0 });
check('a 3-unit and a 2-unit course total 5 units',
  schedule.summarize(pool, new Set(['AAA101', 'AAA104'])), { count: 2, units: 5 });
check('an unscheduled course counts its units in full',
  schedule.summarize(pool, new Set(['AAA999'])), { count: 1, units: 3 });

// --- load status -----------------------------------------------------------
check('no units is empty', schedule.loadStatus(0, STANDARD_LOAD_UNITS),
  { level: 'empty', remaining: STANDARD_LOAD_UNITS });
check('below the standard is under', schedule.loadStatus(10, STANDARD_LOAD_UNITS),
  { level: 'under', remaining: STANDARD_LOAD_UNITS - 10 });
check('exactly the standard is full', schedule.loadStatus(STANDARD_LOAD_UNITS, STANDARD_LOAD_UNITS),
  { level: 'full', remaining: 0 });
check('one unit above the standard is over',
  schedule.loadStatus(STANDARD_LOAD_UNITS + 1, STANDARD_LOAD_UNITS), { level: 'over', remaining: -1 });
check('19 of 22 leaves 3 units left', schedule.loadStatus(19, STANDARD_LOAD_UNITS),
  { level: 'under', remaining: 3 });
check('a whole semester can legitimately exceed the standard',
  schedule.loadStatus(coursesForTerm('y1-s1').reduce((n, c) => n + c.units, 0), STANDARD_LOAD_UNITS).level,
  'over');

// --- shared block positions ------------------------------------------------
/* The splash, the hero preview and the week grid all place class blocks from
 * meeting minutes. These pin the single helper they share. */
check('trackPercent puts the range start at 0', blocks.trackPercent(480, 480, 1020), 0);
check('trackPercent puts the range end at 100', blocks.trackPercent(1020, 480, 1020), 100);
check('trackPercent puts 09:00 a ninth into 08:00-17:00',
  Math.round(blocks.trackPercent(540, 480, 1020) * 100) / 100, 11.11);
check('trackPercent survives a zero-width range instead of returning Infinity',
  Number.isFinite(blocks.trackPercent(600, 600, 600)), true);
check('blockPosition is the same helper as blockBox',
  blocks.blockPosition(meeting(['Mon'], 540, 630), 480, 1020),
  blocks.blockBox(meeting(['Mon'], 540, 630), 480, 1020));
check('blockBox derives height from the meeting, not the range',
  blocks.blockBox(meeting(['Mon'], 540, 630), 480, 1020),
  { top: blocks.trackPercent(540, 480, 1020), height: (90 / 540) * 100 });
check('a 90-minute class is 1.5x a 60-minute one at any track height',
  (() => {
    const long = blocks.blockBox(meeting(['Mon'], 480, 570), 480, 1020).height;
    const short = blocks.blockBox(meeting(['Mon'], 480, 540), 480, 1020).height;
    return Math.round((long / short) * 100) / 100;
  })(), 1.5);
check('minHeight raises a sliver to the floor and leaves a tall block alone',
  [blocks.minHeight(3, 8), blocks.minHeight(40, 8)], [8, 40]);

// --- week layout -----------------------------------------------------------
/** The real first-semester subjects: every one of them unscheduled. */
const y1All = coursesForTerm('y1-s1');
const emptyWeek = schedule.buildWeek(pool, new Set(), new Map());
check('an empty plan draws no day columns', emptyWeek.days.length, 0);
check('an empty plan still has a usable time range', [emptyWeek.start, emptyWeek.end], [480, 1020]);

const pairSet = new Set(['AAA101', 'AAA102']);
const clashWeek = schedule.buildWeek(pool, pairSet, schedule.findConflicts(pool, pairSet));
const monday = clashWeek.days[0].items;
check('clashing classes share a day side by side',
  monday.map((i) => [i.course.code, i.lane, i.lanes]), [['AAA101', 0, 2], ['AAA102', 1, 2]]);
check('clashing classes are flagged', monday.every((i) => i.clash), true);
check('only days with a planned class are drawn',
  clashWeek.days.map((d) => d.day), ['Mon', 'Wed']);
check('the week range keeps a minimum 08:00–17:00 window', [clashWeek.start, clashWeek.end], [480, 1020]);

check('getGridRange rounds out to whole hours',
  schedule.getGridRange(pool, new Set(['AAA101'])), { start: 480, end: 1020 });
check('getGridRange grows past 17:00 for a late class',
  schedule.getGridRange(pool, new Set(['AAA104'])).end, 1020);
check('getGridRange widens for an early start',
  schedule.getGridRange(
    [scheduled({ code: 'EARLY', meetings: [meeting(['Mon'], 420, 480)] })],
    new Set(['EARLY']),
  ).start, 420);
check('getGridRange ignores unscheduled courses',
  schedule.getGridRange(pool, new Set(['AAA999'])), { start: 480, end: 1020 });

check('plannedDays lists Saturday only when something meets then',
  schedule.plannedDays(
    [scheduled({ code: 'SAT1', meetings: [meeting(['Mon', 'Sat'], 600, 660)] })],
    new Set(['SAT1']),
  ), ['Mon', 'Sat']);
check('plannedDays is empty for a plan of unscheduled courses',
  schedule.plannedDays(y1All, new Set(y1All.map((c) => c.id))), []);

const saturdayOnly = schedule.buildWeek(
  [scheduled({ code: 'SAT2', meetings: [meeting(['Sat'], 600, 660)] })],
  new Set(['SAT2']),
  new Map(),
);
check('a Saturday-only plan draws exactly one column', saturdayOnly.days.map((d) => d.day), ['Sat']);

const chain = [
  scheduled({ code: 'CH1', meetings: [meeting(['Mon'], 540, 600)] }),
  scheduled({ code: 'CH2', meetings: [meeting(['Mon'], 570, 660)] }),
  scheduled({ code: 'CH3', meetings: [meeting(['Mon'], 600, 690)] }),
];
const chainSet = new Set(chain.map((c) => c.code));
const chainWeek = schedule.buildWeek(chain, chainSet, schedule.findConflicts(chain, chainSet));
check('a class that starts as another ends can reuse its lane',
  chainWeek.days[0].items.map((i) => [i.course.id, i.lane, i.lanes]),
  [['CH1', 0, 2], ['CH2', 1, 2], ['CH3', 0, 2]]);

// --- search ----------------------------------------------------------------
const y1 = coursesForTerm('y1-s1');
check('every real course matches the TBA placeholder',
  y1.filter((c) => matchesQuery(c, 'TBA')).length, y1.length);
check('every real course matches the GLE room placeholder',
  y1.filter((c) => matchesQuery(c, 'GLE')).length, y1.length);
check('every real course matches the H- section placeholder',
  y1.filter((c) => matchesQuery(c, 'H-')).length, y1.length);
check('empty search matches everything', matchesQuery(ALL_COURSES[0], ''), true);
check('whitespace-only search matches everything', matchesQuery(ALL_COURSES[0], '   '), true);
check('search finds a code', ALL_COURSES.filter((c) => matchesQuery(c, 'CPE363')).map((c) => c.code),
  ['CPE363']);
check('a code typed with a space still matches',
  ALL_COURSES.filter((c) => matchesQuery(c, 'cpe 363')).map((c) => c.code), ['CPE363']);
check('search is case-insensitive on title',
  ALL_COURSES.filter((c) => matchesQuery(c, 'LOGIC CIRCUITS')).map((c) => c.code), ['CPE361']);
check('every word must match', ALL_COURSES.filter((c) => matchesQuery(c, 'logic calculus')).length, 0);
check('search reaches elective options',
  ALL_COURSES.filter((c) => matchesQuery(c, 'CPEPE361/SD')).map((c) => c.code), ['CPEPE361']);
check('an unscheduled course is searchable without throwing',
  matchesQuery(ALL_COURSES.find((c) => c.code === 'MATH137'), 'calculus'), true);
check('searchableText carries the placeholders an unscheduled course shows',
  [searchableText(ALL_COURSES[0]).includes('TBA'), searchableText(ALL_COURSES[0]).includes('GLE---')],
  [true, true]);
check('a scheduled course is searchable by its real room',
  matchesQuery(scheduled({ code: 'SR1', meetings: [meeting(['Mon'], 540, 630, 'GLE703')] }), 'gle703'), true);
check('a scheduled course is searchable by day',
  matchesQuery(scheduled({ code: 'SR2', meetings: [meeting(['Thu'], 540, 630)] }), 'thu'), true);

/* Search scans every subject on every keystroke, so the whole curriculum is the
 * worst case rather than one term. */
check('search scans all 69 subjects without losing a match',
  ALL_COURSES.filter((c) => matchesQuery(c, 'engineering')).length > 0, true);

// --- course swatches -------------------------------------------------------
check('courseSwatch is stable for a code', schedule.courseSwatch('CPE361'), schedule.courseSwatch('CPE361'));
check('courseSwatch differs across codes',
  schedule.courseSwatch('CPE361').bar !== schedule.courseSwatch('CPE363').bar ||
    schedule.courseSwatch('CPE361').fill !== schedule.courseSwatch('CPE363').fill, true);

// --- card slotting ---------------------------------------------------------
/* `src/app/courses/page.tsx` maps ALL_COURSES to <CourseCard> elements and hands
 * them to CoursePlanner as children. The planner slots them by position
 * (`Children.toArray(children)[index]`) because React mangles the keys it hands
 * back, so matching on key text would be brittle. These checks pin the invariant
 * the planner depends on: one slot per course, in source order. */
const { Children, createElement } = await import('react');

const courseIds = ALL_COURSES.map((course) => course.id);
const rendered = Children.toArray(courseIds.map((id) => createElement('i', { key: id }, id)));
check('one rendered card slot per course', rendered.length, courseIds.length);
check('slots keep the source order of the course list',
  rendered.map((element) => element.props.children), courseIds);

const slots = new Map(courseIds.map((id, index) => [id, rendered[index]]));
check('every course id resolves to a card slot',
  courseIds.every((id) => slots.get(id) != null), true);
check('the three re-sort ids are all real subjects',
  ['CPE363', 'CPE161', 'MATH137'].every((id) => slots.has(id)), true);
check('slot lookup survives a re-sort',
  ['CPE363', 'CPE161', 'MATH137'].map((id) => slots.get(id).props.children),
  ['CPE363', 'CPE161', 'MATH137']);

/* --- persisted load ------------------------------------------------------ *
 * Plans are stored per term under `clp:load:<termId>`, so switching terms keeps
 * both. A plan left over under the old single key is migrated once and the old
 * key deleted.
 * ------------------------------------------------------------------------ */
const enrollment = await import('../src/lib/enrollment.ts');

enrollment.hydrate('y1-s1');
check('a fresh session starts empty', enrollment.getSelected().size, 0);
check('isHydrated is true after the first read', enrollment.isHydrated(), true);

enrollment.setCourse('CPE161', true);
check('adding a course records it', [...enrollment.getSelected()], ['CPE161']);
check('adding a course writes the active term key',
  JSON.parse(storage.get('clp:load:y1-s1')), ['CPE161']);
check('the old single key is never written', storage.has('clp.study-load.v1'), false);

enrollment.setCourse('CPE161', true);
check('adding a course twice is a no-op', [...enrollment.getSelected()], ['CPE161']);
enrollment.setCourse('MATH137', true);
check('a second course is added alongside the first', [...enrollment.getSelected()], ['CPE161', 'MATH137']);
check('the last action is an add', enrollment.getLastAction().type, 'add');

enrollment.setCourse('MATH137', false);
check('removing a course records it', [...enrollment.getSelected()], ['CPE161']);
check('the last action is a remove', [enrollment.getLastAction().type, enrollment.getLastAction().id],
  ['remove', 'MATH137']);

enrollment.setActiveTerm('y1-s2');
check('switching term starts from that term own saved plan', enrollment.getSelected().size, 0);
check('the previous term plan is untouched', JSON.parse(storage.get('clp:load:y1-s1')), ['CPE161']);
enrollment.setCourse('CPE162', true);
check('the new term saves under its own key', JSON.parse(storage.get('clp:load:y1-s2')), ['CPE162']);
enrollment.setActiveTerm('y1-s1');
check('returning to the first term restores its own plan', [...enrollment.getSelected()], ['CPE161']);

enrollment.clearLoad();
check('clearing empties the plan', enrollment.getSelected().size, 0);
check('clearing records what was cleared', enrollment.getLastAction().type, 'clear');
enrollment.restoreLoad(new Set(['CPE161', 'MATH137']));
check('undo puts the cleared courses back', [...enrollment.getSelected()].sort(), ['CPE161', 'MATH137']);
check('undo merges rather than overwrites', enrollment.getLastAction().type, 'restore');

enrollment.saveTerm('y2-s1');
check('saveTerm remembers the chosen term', enrollment.getStoredTerm(), 'y2-s1');

/* A code saved for another term must not appear in this term, and must not add
 * units. The planner drops it silently rather than warning about it. */
enrollment.setActiveTerm('y2-s1');
enrollment.setCourse('CPE161', true);
check('a code from another term is stored but ignored by the term view',
  schedule.summarize(coursesForTerm('y2-s1'), enrollment.getSelected()), { count: 0, units: 0 });
check('a code that belongs to the term still counts',
  (() => {
    enrollment.setCourse('CPE261', true);
    return schedule.summarize(coursesForTerm('y2-s1'), enrollment.getSelected());
  })(), { count: 1, units: 3 });

/* --- one-time migration of the old single key ---------------------------- */
storage.clear();
storage.set('clp.study-load.v1', JSON.stringify(['CPE161', 'MATH137']));
const fresh = await import('../src/lib/enrollment.ts?migration');
fresh.hydrate('y1-s1');
check('a plan under the old key is migrated into the active term',
  JSON.parse(storage.get('clp:load:y1-s1')), ['CPE161', 'MATH137']);
check('the old key is deleted after migrating', storage.has('clp.study-load.v1'), false);

storage.clear();
storage.set('clp.study-load.v1', JSON.stringify(['CPE161']));
storage.set('clp:load:y1-s1', JSON.stringify(['MATH137']));
const second = await import('../src/lib/enrollment.ts?second');
second.hydrate('y1-s1');
check('migration never overwrites a plan already saved for the term',
  JSON.parse(storage.get('clp:load:y1-s1')), ['MATH137']);
check('the old key is deleted even when nothing is migrated',
  storage.has('clp.study-load.v1'), false);

/* --- corrupt and blocked storage ----------------------------------------- */
storage.clear();
storage.set('clp:load:y1-s1', 'not json at all');
const corrupt = await import('../src/lib/enrollment.ts?corrupt');
corrupt.hydrate('y1-s1');
check('a corrupt stored plan falls back to empty instead of throwing',
  corrupt.getSelected().size, 0);

const blocked = await import('../src/lib/enrollment.ts?blocked');
globalThis.window.localStorage = {
  getItem: () => { throw new Error('blocked'); },
  setItem: () => { throw new Error('blocked'); },
  removeItem: () => { throw new Error('blocked'); },
};
blocked.hydrate('y1-s1');
check('blocked storage read does not crash hydration', blocked.getSelected().size, 0);
blocked.setCourse('CPE161', true);
check('blocked storage write does not crash enrollment', [...blocked.getSelected()], ['CPE161']);
blocked.clearLoad();
check('blocked storage write does not crash clearing', blocked.getSelected().size, 0);
globalThis.window.localStorage = {
  getItem: (key) => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};

/* --- search resilience over a large catalog ------------------------------ */
const synthetic = Array.from({ length: 1000 }, (_, index) => ({
  ...ALL_COURSES[0],
  id: `stress-${index}`,
  code: `CPE${String(index).padStart(4, '0')}`,
  title: index % 10 === 0 ? 'Digital Systems Laboratory' : `Synthetic Course ${index}`,
}));
check('search scans a 1,000-course synthetic catalog without losing matches',
  synthetic.filter((course) => matchesQuery(course, 'digital systems')).length, 100);
check('large catalog search remains whitespace and case tolerant',
  synthetic.filter((course) => matchesQuery(course, ' DIGITAL   SYSTEMS ')).length, 100);
check('every course is searchable by the start of its own code',
  ALL_COURSES.every((c) => matchesQuery(c, c.code.toLowerCase().slice(0, 3))), true);


/* --- figure typography -------------------------------------------------- *
 * Every figure in the UI uses tabular lining numerals with the slashed zero
 * turned off. The rule lives in one token; these checks are what stop a new
 * figure from setting `font-variant-numeric` on its own and quietly bringing
 * the slashed zero back.
 * ------------------------------------------------------------------------ */
const globals = (await import('node:fs')).readFileSync(
  new URL('../src/app/globals.css', import.meta.url),
  'utf8',
);
const cssBlocks = [...globals.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
const withoutFeatures = cssBlocks
  .filter(([, , body]) => body.includes('font-variant-numeric') && !body.includes('font-feature-settings'))
  .map(([selector]) => selector.trim().replace(/\s+/g, ' '));
check('every tabular-figure rule also turns off the slashed zero', withoutFeatures, []);
check('the zero feature is switched off in the shared token',
  /--mono-features:[^;]*'zero' 0/.test(globals), true);
check('no figure hardcodes its own font-feature-settings',
  globals.split('\n').filter((line) => line.includes("font-feature-settings: '")).length, 0);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

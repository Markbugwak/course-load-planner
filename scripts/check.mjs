/**
 * Logic checks for the planner's two pure modules: schedule math and the
 * persisted study load. No test framework, no browser — the modules are
 * imported directly and run against a fake localStorage.
 *
 *   npm run check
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
const { matchesQuery } = await import('../src/lib/search.ts');
const { courses, STANDARD_LOAD_UNITS } = await import('../src/data/courses.ts');

let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed += 1;
  else failed += 1;
  const detail = ok ? '' : `  got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail}`);
}

const [c1, c2, c3, c4] = courses;

// --- time formatting -------------------------------------------------------
check('formatTime 540 is 09:00', schedule.formatTime(540), '09:00');
check('formatTime 870 is 14:30', schedule.formatTime(870), '14:30');
check('formatTime 480 is 08:00', schedule.formatTime(480), '08:00');
check('formatMeeting', schedule.formatMeeting(c1.meeting), 'Mon · Wed 09:00–10:30');

// --- overlap rules ---------------------------------------------------------
check('partial overlap on a shared day is a clash', schedule.meetingsOverlap(c1.meeting, c2.meeting), true);
check('no shared day is not a clash', schedule.meetingsOverlap(c1.meeting, c3.meeting), false);
check('shared day but far apart is not a clash', schedule.meetingsOverlap(c3.meeting, c4.meeting), false);
check(
  'back-to-back classes are not a clash',
  schedule.meetingsOverlap(
    { days: ['Mon'], start: 540, end: 600, room: 'A' },
    { days: ['Mon'], start: 600, end: 660, room: 'B' },
  ),
  false,
);

// --- conflicts among selected courses --------------------------------------
check('empty selection has no conflicts', schedule.findConflicts(courses, new Set()).size, 0);
check('one selected course has no conflicts', schedule.findConflicts(courses, new Set(['c1'])).size, 0);

const pair = schedule.findConflicts(courses, new Set(['c1', 'c2']));
check('a clashing pair is reported from both sides', [pair.get('c1')?.[0]?.code, pair.get('c2')?.[0]?.code], [
  'CPE363',
  'CPE361',
]);
check('a clashing pair counts once', schedule.countClashes(pair), 1);

const allFour = schedule.findConflicts(courses, new Set(['c1', 'c2', 'c3', 'c4']));
check('unselected courses never produce conflicts', schedule.countClashes(allFour), 1);

// --- unit totals -----------------------------------------------------------
check('empty load', schedule.summarize(courses, new Set()), { count: 0, units: 0 });
check('two courses total 7 units', schedule.summarize(courses, new Set(['c1', 'c4'])), { count: 2, units: 7 });
check(
  'the original four courses total 12 units',
  schedule.summarize(courses, new Set(['c1', 'c2', 'c3', 'c4'])),
  { count: 4, units: 12 },
);
check(
  'the full sample catalog totals 22 units',
  schedule.summarize(courses, new Set(courses.map((course) => course.id))),
  { count: 7, units: 22 },
);
check('standard load is 22 units', STANDARD_LOAD_UNITS, 22);

// --- overlap detail --------------------------------------------------------
check('overlapOf reports the shared days and window', schedule.overlapOf(c1.meeting, c2.meeting), {
  days: ['Mon', 'Wed'],
  start: 600,
  end: 630,
});
check('overlapOf is null when days differ', schedule.overlapOf(c1.meeting, c3.meeting), null);
check(
  'overlapOf is null for back-to-back classes',
  schedule.overlapOf(
    { days: ['Fri'], start: 540, end: 600, room: 'A' },
    { days: ['Fri'], start: 600, end: 660, room: 'B' },
  ),
  null,
);
check(
  'overlapOf only lists the days both classes share',
  schedule.overlapOf(
    { days: ['Mon', 'Tue'], start: 540, end: 600, room: 'A' },
    { days: ['Tue', 'Thu'], start: 570, end: 630, room: 'B' },
  ),
  { days: ['Tue'], start: 570, end: 600 },
);

const everything = new Set(['c1', 'c2', 'c3', 'c4']);
const clashList = schedule.listClashes(courses, everything);
check('listClashes finds each pair once', clashList.length, 1);
check('listClashes names both courses', [clashList[0].a.code, clashList[0].b.code], ['CPE361', 'CPE363']);
check('listClashes ignores courses that are not selected', schedule.listClashes(courses, new Set(['c1'])).length, 0);

// --- load status -----------------------------------------------------------
check('no units is empty', schedule.loadStatus(0, STANDARD_LOAD_UNITS),
  { level: 'empty', remaining: STANDARD_LOAD_UNITS });
check('below the standard is under', schedule.loadStatus(10, STANDARD_LOAD_UNITS),
  { level: 'under', remaining: STANDARD_LOAD_UNITS - 10 });
check('exactly the standard is full', schedule.loadStatus(STANDARD_LOAD_UNITS, STANDARD_LOAD_UNITS),
  { level: 'full', remaining: 0 });
check('one unit above the standard is over', schedule.loadStatus(STANDARD_LOAD_UNITS + 1, STANDARD_LOAD_UNITS),
  { level: 'over', remaining: -1 });
check('19 of 22 leaves 3 units left', schedule.loadStatus(19, STANDARD_LOAD_UNITS),
  { level: 'under', remaining: 3 });

/* --- shared block positions ------------------------------------------------ *
 * The splash, the hero preview and the week grid all place class blocks from
 * meeting minutes. They used to each inline the same division; these pin the
 * single helper they now share.
 * ------------------------------------------------------------------------ */
const blocks = await import('../src/lib/weekblocks.ts');

check('trackPercent puts the range start at 0', blocks.trackPercent(480, 480, 1020), 0);
check('trackPercent puts the range end at 100', blocks.trackPercent(1020, 480, 1020), 100);
check('trackPercent puts 09:00 a sixth into 08:00-17:00',
  Math.round(blocks.trackPercent(540, 480, 1020) * 100) / 100, 11.11);
check('trackPercent survives a zero-width range instead of returning Infinity',
  Number.isFinite(blocks.trackPercent(600, 600, 600)), true);
check('blockBox derives height from the meeting, not the range',
  blocks.blockBox({ days: ['Mon'], start: 540, end: 630, room: 'TL-405' }, 480, 1020),
  { top: blocks.trackPercent(540, 480, 1020), height: (90 / 540) * 100 });
check('a 90-minute class is 1.5x a 60-minute one at any track height',
  (() => {
    const long = blocks.blockBox({ days: ['Mon'], start: 480, end: 570, room: 'A' }, 480, 1020).height;
    const short = blocks.blockBox({ days: ['Mon'], start: 480, end: 540, room: 'A' }, 480, 1020).height;
    return Math.round((long / short) * 100) / 100;
  })(), 1.5);
check('minHeight raises a sliver to the floor and leaves a tall block alone',
  [blocks.minHeight(3, 8), blocks.minHeight(40, 8)], [8, 40]);

// --- week layout -----------------------------------------------------------
const emptyWeek = schedule.buildWeek(courses, new Set(), new Map());
check('empty week shows Monday to Friday', emptyWeek.days.map((d) => d.day), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
check('empty week has a default time range', [emptyWeek.start, emptyWeek.end], [480, 1020]);
check('empty week has no classes', emptyWeek.days.every((d) => d.items.length === 0), true);

const pairSet = new Set(['c1', 'c2']);
const clashWeek = schedule.buildWeek(courses, pairSet, schedule.findConflicts(courses, pairSet));
const monday = clashWeek.days[0].items;
check('clashing classes share a day side by side', monday.map((i) => [i.course.code, i.lane, i.lanes]), [
  ['CPE361', 0, 2],
  ['CPE363', 1, 2],
]);
check('clashing classes are flagged', monday.every((i) => i.clash), true);
check('week range keeps a minimum 08:00–17:00 window', [clashWeek.start, clashWeek.end], [480, 1020]);
check('days without classes are empty', clashWeek.days[1].items.length, 0);

const fullWeek = schedule.buildWeek(courses, everything, schedule.findConflicts(courses, everything));
const tuesday = fullWeek.days[1].items;
check('separate classes on one day each get the full width', tuesday.map((i) => [i.lane, i.lanes]), [
  [0, 1],
  [0, 1],
]);
check('only the clashing pair is flagged', tuesday.some((i) => i.clash), false);

const saturdayCourse = {
  id: 'sat',
  code: 'TEST100',
  title: 'Saturday class',
  units: 1,
  section: 'X',
  meeting: { days: ['Sat'], start: 600, end: 660, room: 'R' },
};
const withSaturday = schedule.buildWeek([...courses, saturdayCourse], new Set(['sat']), new Map());
check('Saturday appears only when a selected class meets then', withSaturday.days.length, 6);

const chain = [
  { ...saturdayCourse, id: 'x', meeting: { days: ['Mon'], start: 540, end: 600, room: 'A' } },
  { ...saturdayCourse, id: 'y', meeting: { days: ['Mon'], start: 570, end: 660, room: 'B' } },
  { ...saturdayCourse, id: 'z', meeting: { days: ['Mon'], start: 600, end: 690, room: 'C' } },
];
const chainSet = new Set(['x', 'y', 'z']);
const chainWeek = schedule.buildWeek(chain, chainSet, schedule.findConflicts(chain, chainSet));
check('a class that starts as another ends can reuse its lane', chainWeek.days[0].items.map((i) => [i.course.id, i.lane, i.lanes]), [
  ['x', 0, 2],
  ['y', 1, 2],
  ['z', 0, 2],
]);

// --- search ----------------------------------------------------------------
const ids = (query) => courses.filter((c) => matchesQuery(c, query)).map((c) => c.id);
const allIds = courses.map((course) => course.id);
check('empty search matches everything', ids(''), allIds);
check('whitespace-only search matches everything', ids('   '), allIds);
check('search is case-insensitive on title', ids('SOFTWARE'), ['c1', 'c2']);
check('a code typed with a space still matches', ids('cpe 363'), ['c2']);
check('search by room', ids('gle703'), ['c1', 'c5']);
check('search by meeting day', ids('thu'), ['c3', 'c4']);
check('every word must match', ids('arch thu'), ['c4']);
check('no match returns nothing', ids('zzz'), []);

// --- persisted load --------------------------------------------------------
const load = await import('../src/lib/enrollment.ts');

check('server revision starts at 0', load.getRevision(), 0);
check('nothing selected before hydration', load.getSelected().size, 0);

storage.set('clp.study-load.v1', JSON.stringify(['c1', 'c3']));
load.hydrate();
check('hydrate restores saved ids', [...load.getSelected()].sort(), ['c1', 'c3']);
check('hydrate announces itself once', load.getRevision(), 1);

load.hydrate();
check('hydrate is idempotent', load.getRevision(), 1);

load.setCourse('c2', true);
check('enrolling persists immediately', JSON.parse(storage.get('clp.study-load.v1')).sort(), ['c1', 'c2', 'c3']);

load.setCourse('c2', true);
check('enrolling twice is a no-op', load.getRevision(), 2);

load.setCourse('c1', false);
check('dropping persists immediately', JSON.parse(storage.get('clp.study-load.v1')).sort(), ['c2', 'c3']);

load.clearLoad();
check('clear empties the saved load', JSON.parse(storage.get('clp.study-load.v1')), []);
check('clear leaves nothing selected', load.getSelected().size, 0);

const revisionAfterClear = load.getRevision();
load.clearLoad();
check('clearing an empty load is a no-op', load.getRevision(), revisionAfterClear);

load.setCourse('c4', true);
load.restoreLoad(new Set(['c1', 'c4']));
check('restoreLoad merges with courses enrolled since', [...load.getSelected()].sort(), ['c1', 'c4']);
const revisionBeforeRestore = load.getRevision();
load.restoreLoad(new Set(['c1']));
check('restoring courses already enrolled is a no-op', load.getRevision(), revisionBeforeRestore);
check('restore persists immediately', JSON.parse(storage.get('clp.study-load.v1')).sort(), ['c1', 'c4']);

storage.set('clp.study-load.v1', '{not json');
const fresh = await import('../src/lib/enrollment.ts?corrupt');
fresh.hydrate();
check('corrupt storage falls back to an empty load', fresh.getSelected().size, 0);


/* --- additional edge cases ----------------------------------------------- */
check('formatTime handles midnight', schedule.formatTime(0), '00:00');
check('formatTime handles the last minute of a day', schedule.formatTime(1439), '23:59');
check('same time on different weekdays is not a clash', schedule.meetingsOverlap({ days: ['Mon'], start: 540, end: 600, room: 'A' }, { days: ['Tue'], start: 540, end: 600, room: 'B' }), false);
check('identical meeting windows collide', schedule.overlapOf({ days: ['Fri'], start: 540, end: 600, room: 'A' }, { days: ['Fri'], start: 540, end: 600, room: 'B' }), { days: ['Fri'], start: 540, end: 600 });
check('empty search matches all with whitespace', matchesQuery(c1, '   '), true);
check('search can match section', matchesQuery(c1, 'h1'), true);
check('search can match title fragments', matchesQuery(c4, 'arch'), true);
const triple = [ { ...saturdayCourse, id: 'p', meeting: { days: ['Wed'], start: 540, end: 660, room: 'A' } }, { ...saturdayCourse, id: 'q', meeting: { days: ['Wed'], start: 570, end: 630, room: 'B' } }, { ...saturdayCourse, id: 'r', meeting: { days: ['Wed'], start: 600, end: 690, room: 'C' } } ];
const tripleSelected = new Set(['p', 'q', 'r']);
const tripleConflicts = schedule.findConflicts(triple, tripleSelected);
check('three-way overlapping classes report three unique pairs', schedule.countClashes(tripleConflicts), 3);
check('three-way overlap produces three clash entries', schedule.listClashes(triple, tripleSelected).length, 3);
check('unselected classes are excluded from week layout', schedule.buildWeek(triple, new Set(['q']), new Map()).days[2].items.map(i => i.course.id), ['q']);
storage.set('clp.study-load.v1', JSON.stringify([1, 'c2', null, 'c2']));
const filtered = await import('../src/lib/enrollment.ts?filtered');
filtered.hydrate();
check('hydration filters non-string ids and deduplicates', [...filtered.getSelected()], ['c2']);

/* --- storage permission failures ------------------------------------------ */
window.localStorage.getItem = () => { throw new Error('storage access denied'); };
window.localStorage.setItem = () => { throw new Error('storage quota or access denied'); };
const blocked = await import('../src/lib/enrollment.ts?blocked');
blocked.hydrate();
check('blocked localStorage read does not crash hydration', blocked.getSelected().size, 0);
blocked.setCourse('c1', true);
check('blocked localStorage write does not crash enrollment', [...blocked.getSelected()], ['c1']);
blocked.clearLoad();
check('blocked localStorage write does not crash clearing', blocked.getSelected().size, 0);

/* --- larger-catalog search resilience ------------------------------------ */
const syntheticCatalog = Array.from({ length: 1000 }, (_, index) => ({
  ...c1,
  id: `stress-${index}`,
  code: `CPE${String(index).padStart(4, '0')}`,
  title: index % 10 === 0 ? 'Digital Systems Laboratory' : `Synthetic Course ${index}`,
  section: `S${index}`,
  meeting: { ...c1.meeting, room: `ROOM-${index}` },
}));
check('search scans a 1,000-course synthetic catalog without losing matches', syntheticCatalog.filter((course) => matchesQuery(course, 'digital systems')).length, 100);
check('large catalog search remains whitespace and case tolerant', syntheticCatalog.filter((course) => matchesQuery(course, ' DIGITAL   SYSTEMS ')).length, 100);

/* --- card slotting ------------------------------------------------------- *
 * `src/app/courses/page.tsx` maps the four courses to <CourseCard> elements and
 * hands them to CoursePlanner as children. The planner slots them by position
 * (`Children.toArray(children)[index]`) because React mangles the keys it hands
 * back ('.$c1'), so matching on key text would be brittle. These checks pin the
 * invariant the planner depends on: one slot per course, in source order.
 * ------------------------------------------------------------------------ */
const { Children, createElement } = await import('react');

const courseIds = courses.map((course) => course.id);
const rendered = Children.toArray(courseIds.map((id) => createElement('i', { key: id }, id)));
check('one rendered card slot per course', rendered.length, courseIds.length);
check('slots keep the source order of the course list', rendered.map((element) => element.props.children), courseIds);

const slots = new Map(courseIds.map((id, index) => [id, rendered[index]]));
check('every course id resolves to a card slot', courseIds.every((id) => slots.get(id) != null), true);
check('slot lookup survives a re-sort', ['c4', 'c2', 'c3', 'c1'].map((id) => slots.get(id).props.children), ['c4', 'c2', 'c3', 'c1']);

/* --- official curriculum transcription ---------------------------------- *
 * The AY 2018-2019 BS CPE sheet prints a unit total for every term and a grand
 * total at the foot. Asserting src/data/curriculum.ts reproduces all of them is
 * what keeps a transcription slip out of the UI.
 * ------------------------------------------------------------------------ */
const {
  curriculum,
  curriculumUnits,
  termUnits,
  electives,
  CURRICULUM_TOTAL,
  allCurriculumCodes,
} = await import('../src/data/curriculum.ts');

/** Term totals exactly as printed on the curriculum sheet. */
const printedTotals = [
  ['1 First', 23, 2, 25],
  ['1 Second', 22, 2, 24],
  ['2 First', 22, 2, 24],
  ['2 Second', 17, 5, 22],
  ['2 Summer', 5, 1, 6],
  ['3 First', 20, 4, 24],
  ['3 Second', 19, 5, 24],
  ['3 Summer', 6, 0, 6],
  ['4 First', 14, 7, 21],
  ['4 Second', 14, 3, 17],
];

check('curriculum has the ten terms on the sheet', curriculum.length, printedTotals.length);

printedTotals.forEach(([label, lec, lab, total], index) => {
  const computed = termUnits(curriculum[index]);
  check(`year ${label} semester totals match the sheet`, [computed.lec, computed.lab, computed.total], [lec, lab, total]);
});

const grand = curriculumUnits();
check('curriculum grand total matches the sheet (162 lec + 31 lab = 193)', [grand.lec, grand.lab, grand.total], [162, 31, 193]);
check('grand total agrees with the exported constant', [grand.lec, grand.lab, grand.total], [CURRICULUM_TOTAL.lec, CURRICULUM_TOTAL.lab, CURRICULUM_TOTAL.total]);

check('every subject code is unique across the curriculum', new Set(allCurriculumCodes).size, allCurriculumCodes.length);
check('no subject carries zero units', curriculum.some((term) => term.courses.some((c) => c.lec + c.lab === 0)), false);
check('elective slots list their options', electives.every((slot) => slot.options.length > 0), true);

/** The planner's four demo courses against the official sheet. */
const byCode = new Map(allCurriculumCodes.map((code, i) => [code, i]));
check('CPEPE361, CPE363 and CPE463 are real curriculum subjects',
  ['CPEPE361', 'CPE363', 'CPE463'].every((code) => byCode.has(code)), true);
check('CPEPE361 is worth 3 units on the sheet',
  (() => { const c = curriculum.flatMap((t) => t.courses).find((x) => x.code === 'CPEPE361'); return c.lec + c.lab; })(), 3);
check('planner catalog uses CPE361, not a doubled CPEPE prefix', courses.some((course) => course.code === 'CPE361'), true);
check('no planner code uses a doubled CPEPE prefix', courses.some((course) => course.code.startsWith('CPEPE')), false);
check('ES085 is not part of the 2018-2019 curriculum', byCode.has('ES085'), false);

check('toMinutes(9, 30) is 570', schedule.toMinutes(9, 30), 570);
check('overlaps aliases meetingsOverlap', schedule.overlaps(c1.meeting, c2.meeting), true);
check('getConflicts aliases findConflicts', schedule.getConflicts(courses, new Set(['c1', 'c2'])).size, 2);
check('getGridRange empty load uses the 08:00–17:00 floor', schedule.getGridRange(courses, new Set()), { start: 480, end: 1020 });
check('courseSwatch is stable for a code', schedule.courseSwatch('CPE361'), schedule.courseSwatch('CPE361'));
check('courseSwatch differs across codes', schedule.courseSwatch('CPE361').bar !== schedule.courseSwatch('ES085').bar || schedule.courseSwatch('CPE361').fill !== schedule.courseSwatch('ES085').fill, true);
/* --- planner terms ------------------------------------------------------- *
 * The Term control lists real academic terms from one constant list. Two carry
 * a schedule; the rest stay visible but disabled. The 1st Semester set totals
 * 22 units, exactly the standard load, and the 3rd Year term totals 24, which
 * is what makes the overload state reachable.
 * ------------------------------------------------------------------------ */
const { thirdYearFirstSem, catalogs, allCatalogCourses, ACADEMIC_TERMS, NO_SCHEDULE_HINT } =
  await import('../src/data/courses.ts');

check('the term list is one constant source of labels',
  catalogs.map((c) => c.label), ACADEMIC_TERMS.map((t) => t.label));
check('every catalog id matches a term in the constant list',
  catalogs.every((c) => ACADEMIC_TERMS.some((t) => t.id === c.id)), true);
check('the default term is 1st Semester AY 2026-2027', catalogs[0].id, 'ay2026-1s');
check('the default term carries the whole sample schedule', catalogs[0].courses.length, courses.length);
check('two terms have a schedule', catalogs.filter((c) => c.courses.length > 0).length, 2);
check('terms without a schedule say so and stay empty',
  catalogs.filter((c) => c.courses.length === 0).map((c) => c.note),
  [NO_SCHEDULE_HINT, NO_SCHEDULE_HINT]);
check('third year first semester has the eight subjects on the sheet', thirdYearFirstSem.length, 8);
check('third year first semester totals 24 units', thirdYearFirstSem.reduce((n, c) => n + c.units, 0), 24);
check('that term crosses the 22-unit standard, so overload is reachable',
  schedule.loadStatus(thirdYearFirstSem.reduce((n, c) => n + c.units, 0), STANDARD_LOAD_UNITS).level, 'over');
check('the sample schedule sits exactly at the standard load',
  schedule.loadStatus(courses.reduce((n, c) => n + c.units, 0), STANDARD_LOAD_UNITS).level, 'full');

const termIds = new Set(thirdYearFirstSem.map((c) => c.id));
check('every term subject has a unique id', termIds.size, thirdYearFirstSem.length);
check('catalog ids never collide', new Set(allCatalogCourses.map((c) => c.id)).size, allCatalogCourses.length);
/* Three codes appear in both sets -- CPE331, CPE361, CPE363 -- but each carries
 * its own id, section and meeting time, so they stay distinct cards. */
check('the term shares exactly three codes with the lab set',
  courses.filter((c) => thirdYearFirstSem.some((t) => t.code === c.code)).map((c) => c.code).sort(),
  ['CPE331', 'CPE361', 'CPE363']);

// Two deliberate overlaps: CPE381/CPEPE361 on Wednesday, ES038/CPE335 on Thursday.
const allTerm = new Set(termIds);
const termClashes = schedule.listClashes(thirdYearFirstSem, allTerm).map((c) => [c.a.code, c.b.code].sort().join('+')).sort();
check('enrolling the whole term surfaces exactly the two intended clashes', termClashes,
  ['CPE335+ES038', 'CPE381+CPEPE361']);
check('back-to-back classes in the term are not flagged',
  schedule.listClashes(thirdYearFirstSem, new Set(['cpe361', 'cpepe361'])).length, 0);
/* Two modules carry third-year data, so they can disagree. They did: CPE381 was
 * entered with its 3 lab hours instead of its 1 lab unit. Comparing them makes
 * that a test failure rather than a wrong number on screen. */
const officialTerm = curriculum.find((t) => t.year === 3 && t.term === 'First Semester');
check('third year first semester agrees with the official sheet on every subject',
  thirdYearFirstSem.map((c) => {
    const official = officialTerm.courses.find((o) => o.code === c.code);
    return official ? [c.code, c.units, official.lec + official.lab] : [c.code, c.units, null];
  }),
  thirdYearFirstSem.map((c) => [c.code, c.units, c.units]));
check('every term subject exists on the official sheet',
  thirdYearFirstSem.every((c) => officialTerm.courses.some((o) => o.code === c.code)), true);
check('every term title matches the sheet verbatim',
  thirdYearFirstSem.filter((c) => {
    const o = officialTerm.courses.find((x) => x.code === c.code);
    return o && o.title !== c.title;
  }).map((c) => c.code), []);

check('every course across every catalog is searchable',
  allCatalogCourses.every((c) => matchesQuery(c, c.code.toLowerCase().slice(0, 4))), true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);

/**
 * Smoke checks against the built app. `npm run build` first, then this starts
 * `next start` on a local port and asserts what the three routes actually serve.
 *
 *   npm run build && npm run smoke
 *
 * These are the checks a unit test cannot make: that the server-rendered HTML
 * still contains every card, that the splash never leaks into it, and that the
 * shipped stylesheet kept the rules the motion and accessibility work depends
 * on.
 */

import { spawn } from 'node:child_process';

const port = 4173;
const base = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '-p', String(port)],
  { stdio: 'ignore' },
);

let passed = 0;
let failed = 0;

function check(name, ok) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}`);
}

async function wait() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Server readiness timeout');
}

try {
  await wait();

  const landing = await fetch(base);
  const landingHtml = await landing.text();
  check('landing route HTTP 200', landing.status === 200);
  check('landing heading rendered', landingHtml.includes('Plan your semester.'));
  check('landing copy is computed from the curriculum',
    landingHtml.includes('69 subjects') && landingHtml.includes('193 units'));
  check('the landing heading is a splash focus target', landingHtml.includes('<h1 tabindex="-1"'));
  check('the splash is client-gated, never in the server HTML',
    !landingHtml.includes('splash-backdrop'));

  const planner = await fetch(`${base}/courses`);
  const html = await planner.text();
  check('planner route HTTP 200', planner.status === 200);
  check('catalog heading rendered', html.includes('Available courses'));

  /* The server page maps the whole curriculum to card elements, and the planner
   * renders the ones in the term that is open — so the default term's ten
   * subjects are in the first HTML response, not all 69. */
  check('the server renders a card for every subject in the open term',
    (html.match(/Add to plan/g) || []).length === 10);
  check('every first-semester subject is in the server HTML',
    ['CPE131', 'CPE161', 'CHEM131', 'CHEM181', 'MATH031', 'MATH137', 'NSTP111', 'PE103', 'PSYCH031', 'STS031']
      .every((code) => html.includes(`>${code}<`)));
  for (const code of ['CPE131', 'CPE161', 'CPE361', 'CPE363', 'CPEPE361', 'MATH137']) {
    check(`course card rendered for ${code}`, html.includes(code));
  }
  check('CPE361 keeps its real title', html.includes('Logic Circuits and Design'));
  check('CPEPE361 keeps its real title', html.includes('Track Course 1'));

  check('unscheduled courses print the time placeholder', html.includes('TBA'));
  check('unscheduled courses print the room placeholder', html.includes('GLE--- - H-'));
  check('the elective slot lists its options', html.includes('CPEPE361/SD'));
  check('the planner warns timetable details may vary by school and year',
    html.includes('Timetable details may vary by school and academic year.'));
  check('the planner avoids user-specific schedule attribution',
    !html.includes('you provided') && !html.includes('placed in this term as requested'));
  check('the footer names the curriculum year',
    html.includes('Curriculum Year 2018 - 2019, BS Computer Engineering, CIT-U'));

  /* Nothing from the old invented dataset may survive into a page. */
  for (const stale of ['ES085', 'TL-404', 'TL-405', 'CPE Lab', 'CPE 3A', 'CPE 2B']) {
    check(`no old sample data (${stale})`, !html.includes(stale));
  }
  check('no old sample data on the landing page either',
    ['ES085', 'TL-4', 'CPE Lab', 'CPE 3A'].every((stale) => !landingHtml.includes(stale)));

  /* The Day filter cannot work while no subject has a meeting time. */
  check('the Day filter is disabled with a hint',
    html.includes('No schedules yet') && /disabled=""/.test(html));
  check('all ten terms are selectable', (html.match(/<option/g) || []).length >= 10);
  check('the default term is first year first semester', html.includes('1st Year · 1st Semester'));
  check('search UI rendered', html.toLowerCase().includes('search'));
  check('load bar shows a skeleton before the saved load is read',
    html.includes('load-bar-skeleton') && !html.includes('load-total'));

  const curriculum = await fetch(`${base}/curriculum`);
  const curriculumHtml = await curriculum.text();
  check('curriculum route HTTP 200', curriculum.status === 200);
  check('curriculum renders all ten terms',
    (curriculumHtml.match(/class="subject-table"/g) || []).length === 10);
  check('curriculum states the 193-unit total', curriculumHtml.includes('193'));
  check('curriculum names the degree', curriculumHtml.includes('BS Computer'));
  check('curriculum lists the track electives', curriculumHtml.includes('CPEPE361/SD'));

  const cssHref = (html.match(/\/_next\/static\/chunks\/[^"]+\.css/) || [])[0];
  check('stylesheet is linked', Boolean(cssHref));
  if (cssHref) {
    const css = await (await fetch(`${base}${cssHref}`)).text();
    check('reduced motion turns all animation off',
      /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none!important/.test(css));
    check('the motion set is present',
      ['card-in', 'badge-pop', 'notice-in', 'meter-sweep'].every((key) => css.includes(key)));
    check('one control height drives every control', css.includes('--control-h:44px'));
    check('no control is left on the old 46px height', !/height:46px/.test(css));
    /* The minifier normalises the quotes, so match either style. */
    check('figure features disable the slashed zero', /["']zero["']\s*0/.test(css));
    check('the week gutter is at least 56px wide', /grid-template-columns:56px repeat/.test(css));
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed === 0 ? 0 : 1;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  server.kill('SIGTERM');
}

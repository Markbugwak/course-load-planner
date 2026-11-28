import Link from 'next/link';
import LogoMark from './LogoMark';
import { CURRICULUM_DEGREE, CURRICULUM_YEAR, allCurriculumCodes, curriculumUnits } from '@/data/curriculum';
import { STANDARD_LOAD_UNITS } from '@/data/courses';

const links = [
  { href: '/courses', label: 'Planner' },
  { href: '/curriculum', label: 'Curriculum' },
  { href: '/courses#week', label: 'Your week' },
];

/**
 * Site footer, shared by all three routes.
 *
 * It sits outside `.shell` and puts a `.shell` inside itself, so it spans the
 * viewport without a negative margin. The earlier version bled out with
 * `margin-inline: calc(var(--pad-shell) * -1)`, which silently broke whenever a
 * breakpoint changed the shell padding without changing the variable.
 */
export default function SiteFooter() {
  const curriculum = curriculumUnits();

  const facts = [
    { label: 'Standard load', value: `${STANDARD_LOAD_UNITS} units`, href: '/curriculum' },
    { label: 'Curriculum total', value: `${curriculum.total} units`, href: '/curriculum' },
    { label: 'Subjects', value: String(allCurriculumCodes.length), href: '/curriculum' },
  ];

  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <div className="footer-brand">
          <Link className="footer-wordmark" href="/">
            <LogoMark className="logo-mark" />
            Course Load Planner
          </Link>
          <p className="footer-tag">
            Pick your courses, watch your units against the standard load, and catch schedule
            clashes before they reach the enrolment form.
          </p>
        </div>

        <nav className="footer-nav" aria-label="Footer">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <a href="#top">Back to top</a>
        </nav>

        <dl className="footer-facts">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>
                <Link href={fact.href}>{fact.value}</Link>
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="shell footer-legal">
        <p>
          Course codes and units are reproduced from the {CURRICULUM_DEGREE} curriculum, AY{' '}
          {CURRICULUM_YEAR}. Meeting times, rooms and sections are not published on that sheet and
          are illustrative here.
        </p>
        <p className="footer-built">Next.js 16 · React 19 · No UI framework</p>
      </div>
    </footer>
  );
}

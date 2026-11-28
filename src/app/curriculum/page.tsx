import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import {
  CURRICULUM_COLLEGE,
  CURRICULUM_DEGREE,
  CURRICULUM_YEAR,
  allCurriculumCodes,
  curriculum,
  curriculumUnits,
  electives,
  termUnits,
  type CurriculumTerm,
} from '@/data/curriculum';

export const metadata: Metadata = {
  title: 'Curriculum',
  description:
    'The official CIT–U Bachelor of Science in Computer Engineering curriculum, AY 2018–2019, by year and semester, with unit totals and prerequisites.',
};

const YEAR_NAMES = ['', 'First Year', 'Second Year', 'Third Year', 'Fourth Year'];

/** Group the ten terms under their year so the page reads like the sheet. */
function byYear(terms: CurriculumTerm[]) {
  const years: { year: number; terms: CurriculumTerm[] }[] = [];
  for (const term of terms) {
    const last = years[years.length - 1];
    if (last && last.year === term.year) last.terms.push(term);
    else years.push({ year: term.year, terms: [term] });
  }
  return years;
}

function unitsLabel(n: number): string {
  return `${n} ${n === 1 ? 'unit' : 'units'}`;
}

/**
 * Server Component. The curriculum is static, so the whole page renders on the
 * server and ships no JavaScript of its own.
 */
export default function CurriculumPage() {
  const years = byYear(curriculum);
  const grand = curriculumUnits();

  return (
    <main id="top">
      <a className="skip-link" href="#year-1">
        Skip to first year
      </a>

      <SiteHeader active="curriculum" />

      <div className="shell">
        <section className="intro">
          <p className="eyebrow">
            Cebu Institute of Technology – University · {CURRICULUM_COLLEGE}
          </p>
          <h1>
            BS Computer <em>Engineering.</em>
          </h1>
          <p className="intro-copy">
            {CURRICULUM_DEGREE}, curriculum year {CURRICULUM_YEAR}. Every subject below is
            transcribed from the official curriculum sheet, and each term&rsquo;s unit total is
            checked against the total printed on that sheet.
          </p>
        </section>

        <dl className="curriculum-stats">
          <div>
            <dt>Total academic units</dt>
            <dd>{grand.total}</dd>
          </div>
          <div>
            <dt>Lecture</dt>
            <dd>{grand.lec}</dd>
          </div>
          <div>
            <dt>Laboratory</dt>
            <dd>{grand.lab}</dd>
          </div>
          <div>
            <dt>Subjects</dt>
            <dd>{allCurriculumCodes.length}</dd>
          </div>
        </dl>

        {years.map(({ year, terms }) => (
          <section key={year} className="curriculum-year" id={`year-${year}`} aria-labelledby={`year-${year}-heading`}>
            <div className="section-head">
              <h2 id={`year-${year}-heading`}>{YEAR_NAMES[year]}</h2>
              <p className="section-note">
                {unitsLabel(terms.reduce((sum, term) => sum + termUnits(term).total, 0))} across{' '}
                {terms.length} {terms.length === 1 ? 'term' : 'terms'}
              </p>
            </div>

            {terms.map((term) => {
              const totals = termUnits(term);
              const termId = `term-${year}-${term.term.replace(/\s+/g, '-').toLowerCase()}`;
              return (
                <section key={termId} className="curriculum-term" aria-labelledby={`${termId}-heading`}>
                  <header className="term-head">
                    <h3 id={`${termId}-heading`}>{term.term}</h3>
                    <p className="term-total">
                      <span>{totals.total}</span> units · {totals.lec} lec · {totals.lab} lab
                    </p>
                  </header>

                  <table className="subject-table">
                    <caption className="sr-only">
                      {YEAR_NAMES[year]}, {term.term} subjects with hours, units and prerequisites
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Code</th>
                        <th scope="col">Subject name / description</th>
                        <th scope="col">
                          Lec<span className="sr-only">ture units</span>
                        </th>
                        <th scope="col">
                          Lab<span className="sr-only">oratory units</span>
                        </th>
                        <th scope="col">Units</th>
                        <th scope="col">Pre-requisite</th>
                      </tr>
                    </thead>
                    <tbody>
                      {term.courses.map((course) => (
                        <tr key={course.code}>
                          <th scope="row" className="subject-code">
                            {course.code}
                          </th>
                          <td className="subject-title">
                            {course.title}
                            {course.coreq.length > 0 && (
                              <span className="subject-coreq">Co-req: {course.coreq.join(', ')}</span>
                            )}
                          </td>
                          <td className="subject-num">{course.lec || '—'}</td>
                          <td className="subject-num">{course.lab || '—'}</td>
                          <td className="subject-units">{course.lec + course.lab}</td>
                          <td className="subject-prereq">{course.prereq.length > 0 ? course.prereq.join(', ') : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th scope="row" colSpan={2}>
                          Total
                        </th>
                        <td className="subject-num">{totals.lec}</td>
                        <td className="subject-num">{totals.lab}</td>
                        <td className="subject-units">{totals.total}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </section>
              );
            })}
          </section>
        ))}

        <section className="curriculum-electives" id="electives" aria-labelledby="electives-heading">
          <div className="section-head">
            <h2 id="electives-heading">Elective subjects</h2>
            <p className="section-note">What may fill each slot</p>
          </div>
          <ul className="elective-list">
            {electives.map((slot) => (
              <li key={slot.slot}>
                <h3>{slot.slot}</h3>
                <ul>
                  {slot.options.map((option) => (
                    <li key={option.code}>
                      <span className="subject-code">{option.code}</span>
                      <span>{option.title}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <p className="data-note" role="note">
          <strong>Source:</strong> Cebu Institute of Technology – University, {CURRICULUM_COLLEGE},{' '}
          {CURRICULUM_DEGREE} curriculum sheet, AY {CURRICULUM_YEAR}. Subject codes, titles, hours,
          units and prerequisites are reproduced from that sheet. Meeting times, rooms and sections
          are not published on it, so anywhere this planner shows them they remain illustrative.
        </p>

        <footer className="footer">
          <span>Course Load Planner</span>
          <span>
            {CURRICULUM_DEGREE} · AY {CURRICULUM_YEAR}
          </span>
        </footer>
      </div>
    </main>
  );
}

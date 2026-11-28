'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Course } from '@/data/courses';
import { STANDARD_LOAD_UNITS } from '@/data/courses';
import { clearLoad, restoreLoad, useStudyLoad } from '@/lib/enrollment';
import { buildWeek, countClashes, findConflicts, listClashes, summarize } from '@/lib/schedule';
import { matchesQuery } from '@/lib/search';
import ConflictNotice from './ConflictNotice';
import CourseCard from './CourseCard';
import SearchField from './SearchField';
import StudyLoadBar from './StudyLoadBar';
import WeekSchedule from './WeekSchedule';

export interface CoursePlannerProps {
  courses: Course[];
}

type View = 'all' | 'enrolled';

export default function CoursePlanner({ courses }: CoursePlannerProps) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('all');
  /** The load as it was before "Clear load", kept so the action can be undone. */
  const [cleared, setCleared] = useState<ReadonlySet<string> | null>(null);
  const { ids } = useStudyLoad();

  // Enrolling in anything new makes the old "Undo" stale, so retire it.
  useEffect(() => {
    if (cleared && ids.size > 0) setCleared(null);
  }, [ids, cleared]);

  // Cache derived planner data so search/view-only changes don't rebuild the schedule or conflicts.
  const load = useMemo(() => summarize(courses, ids), [courses, ids]);
  const conflicts = useMemo(() => findConflicts(courses, ids), [courses, ids]);
  const clashes = useMemo(() => listClashes(courses, ids), [courses, ids]);
  const week = useMemo(() => buildWeek(courses, ids, conflicts), [courses, ids, conflicts]);

  const matches = useMemo(() => courses.filter((course) => matchesQuery(course, query)), [courses, query]);
  const visible = useMemo(
    () => (view === 'enrolled' ? matches.filter((course) => ids.has(course.id)) : matches),
    [view, matches, ids],
  );

  const handleClear = () => {
    setCleared(new Set(ids));
    clearLoad();
  };

  const handleUndo = () => {
    if (cleared) restoreLoad(cleared);
    setCleared(null);
  };

  return (
    <main id="top">
      <a className="skip-link" href="#catalog">
        Skip to courses
      </a>

      <header className="nav-band">
        <div className="shell nav">
          <Link className="wordmark" href="/">
            <span className="wordmark-mark" aria-hidden="true">
              C/P
            </span>
            Course Load Planner
          </Link>
          <nav aria-label="On this page">
            <a href="#catalog">Courses</a>
            <a href="#week">Your week</a>
          </nav>
        </div>
      </header>

      <StudyLoadBar
        count={load.count}
        units={load.units}
        clashes={countClashes(conflicts)}
        onClear={handleClear}
      />

      <div className="shell">
        <section className="intro">
          <h1>
            Course <em>load.</em>
          </h1>
          <p className="intro-copy">
            Choose the courses you plan to take this semester. Your load is saved on this device, and
            classes that overlap are flagged as you go.
          </p>
          <p className="data-note" role="note">
            <strong>Sample schedule:</strong> course offerings, sections, rooms, and meeting times are illustrative. Confirm official details with CIT–U before planning your enrolment.
          </p>
        </section>

        <ConflictNotice clashes={clashes} />

        <section className="catalog" id="catalog" aria-labelledby="catalog-heading">
          <div className="section-head">
            <h2 id="catalog-heading">Available courses</h2>
            <p className="section-note" role="status">
              Showing {visible.length} of {courses.length}
            </p>
          </div>

          <div className="tools">
            <SearchField value={query} onChange={setQuery} />

            <div className="segmented" role="group" aria-label="Which courses to show">
              <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>
                All courses
              </button>
              <button type="button" aria-pressed={view === 'enrolled'} onClick={() => setView('enrolled')}>
                In my load <span className="segmented-count">{load.count}</span>
              </button>
            </div>
          </div>

          {visible.length > 0 && (
            <ul className="course-grid">
              {visible.map((course) => (
                <li key={course.id}>
                  <CourseCard course={course} conflicts={conflicts.get(course.id) ?? []} />
                </li>
              ))}
            </ul>
          )}

          {visible.length === 0 && matches.length === 0 && (
            <div className="empty">
              <p>
                No course matches <strong>“{query.trim()}”</strong>.
              </p>
              <p className="empty-hint">Try a course code, part of a title, a room, or a day like Thu.</p>
              <button type="button" className="btn btn-outline" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          )}

          {visible.length === 0 && matches.length > 0 && (
            <div className="empty">
              <p>{query.trim() ? 'None of the matching courses are in your load.' : 'Your load is empty.'}</p>
              <p className="empty-hint">Enroll in a course and it will be listed here.</p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setQuery('');
                  setView('all');
                }}
              >
                Reset filters
              </button>
            </div>
          )}
        </section>

        <WeekSchedule week={week} count={load.count} />

        <footer className="footer">
          <span>Course Load Planner</span>
          <span>Standard load: {STANDARD_LOAD_UNITS} units</span>
        </footer>
      </div>

      {cleared && (
        <div className="toast" role="status">
          <p>
            Removed {cleared.size} {cleared.size === 1 ? 'course' : 'courses'} from your load.
          </p>
          <button type="button" className="btn btn-toast" onClick={handleUndo} autoFocus>
            Undo
          </button>
          <button type="button" className="btn btn-toast" onClick={() => setCleared(null)}>
            Dismiss
          </button>
        </div>
      )}
    </main>
  );
}

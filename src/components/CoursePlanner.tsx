'use client';

import { Children, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Catalog, Course } from '@/data/courses';
import { clearLoad, getLastAction, restoreLoad, useStudyLoad } from '@/lib/enrollment';
import { WEEKDAYS, buildWeek, countClashes, findConflicts, listClashes, summarize } from '@/lib/schedule';
import { matchesQuery } from '@/lib/search';
import ConflictNotice from './ConflictNotice';
import { CheckIcon } from './Icons';
import SearchField from './SearchField';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import StudyLoadBar, { type PlannerPanel } from './StudyLoadBar';
import WeekSchedule from './WeekSchedule';

export interface CoursePlannerProps {
  catalogs: Catalog[];
  /**
   * The `<CourseCard>` elements the server page already rendered with `.map()`.
   * The planner is a view controller: it decides which of them to show and in
   * what order, but it never builds them itself.
   */
  children: ReactNode;
}

type View = 'all' | 'enrolled';
type DayFilter = 'any' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
type SortOrder = 'code' | 'title' | 'units' | 'time';

export default function CoursePlanner({ catalogs, children }: CoursePlannerProps) {
  /** Which catalog is on screen. The first is the lecture-deck lab set; the
   *  rest are real curriculum terms for testing heavier loads. */
  const [catalogId, setCatalogId] = useState(catalogs[0].id);
  const catalog = catalogs.find((entry) => entry.id === catalogId) ?? catalogs[0];
  const courses = catalog.courses;
  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('all');
  const [dayFilter, setDayFilter] = useState<DayFilter>('any');
  const [sortOrder, setSortOrder] = useState<SortOrder>('code');
  const [panel, setPanel] = useState<PlannerPanel>('courses');
  /** The load as it was before "Clear load", kept so the action can be undone. */
  const [cleared, setCleared] = useState<ReadonlySet<string> | null>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const { ids, revision } = useStudyLoad();

  useEffect(() => {
    if (cleared && ids.size > 0) setCleared(null);
  }, [ids, cleared]);

  useEffect(() => {
    const action = getLastAction();
    if (action?.type === 'remove') setRemoved(action.id);
    else if (action?.type === 'add' || action?.type === 'clear' || action?.type === 'restore') {
      setRemoved(null);
    }
  }, [revision]);

  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => setRemoved(null), 5000);
    return () => window.clearTimeout(timer);
  }, [removed]);

  const load = useMemo(() => summarize(courses, ids), [courses, ids]);
  const conflicts = useMemo(() => findConflicts(courses, ids), [courses, ids]);
  const clashes = useMemo(() => listClashes(courses, ids), [courses, ids]);
  const week = useMemo(() => buildWeek(courses, ids, conflicts), [courses, ids, conflicts]);
  const clashCount = countClashes(conflicts);

  const cards = useMemo(() => {
    const rendered = Children.toArray(children);
    const every = catalogs.flatMap((entry) => entry.courses);
    return new Map(every.map((course, index) => [course.id, rendered[index]]));
  }, [children, catalogs]);

  const byId = useMemo(() => new Map(courses.map((course) => [course.id, course])), [courses]);
  const offeredDays = useMemo(
    () => WEEKDAYS.filter((day) => courses.some((course) => course.meeting.days.includes(day))),
    [courses],
  );

  const matches = useMemo(() => courses.filter((course) => matchesQuery(course, query)), [courses, query]);
  const filtered = useMemo(
    () => matches.filter((course) => dayFilter === 'any' || course.meeting.days.includes(dayFilter)),
    [matches, dayFilter],
  );
  const visible = useMemo(() => {
    const selected = view === 'enrolled' ? filtered.filter((course) => ids.has(course.id)) : filtered;
    return [...selected].sort((a, b) => {
      if (sortOrder === 'title') return a.title.localeCompare(b.title);
      if (sortOrder === 'units') return b.units - a.units || a.code.localeCompare(b.code);
      if (sortOrder === 'time') return a.meeting.start - b.meeting.start || a.code.localeCompare(b.code);
      return a.code.localeCompare(b.code);
    });
  }, [view, filtered, ids, sortOrder]);

  const handleCatalog = (next: string) => {
    setCatalogId(next);
    setQuery('');
    setDayFilter('any');
    setView('all');
  };

  const handleClear = () => {
    setCleared(new Set(ids));
    setRemoved(null);
    clearLoad();
  };

  const handleUndoClear = () => {
    if (cleared) restoreLoad(cleared);
    setCleared(null);
  };

  const handleUndoRemove = () => {
    if (removed) restoreLoad(new Set([removed]));
    setRemoved(null);
  };

  const removedCourse = removed ? byId.get(removed) : undefined;
  const emptyPlan = view === 'enrolled' && load.count === 0;
  const noFilterMatches = visible.length === 0 && !emptyPlan;
  const filterSummary = [
    query.trim() ? `“${query.trim()}”` : null,
    dayFilter !== 'any' ? dayFilter : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <main id="top">
      <a className="skip-link" href="#catalog">
        Skip to courses
      </a>

      <SiteHeader active="planner" />

      <StudyLoadBar
        count={load.count}
        units={load.units}
        clashes={clashCount}
        onClear={handleClear}
        panel={panel}
        onPanelChange={setPanel}
      />

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        Study load updated: {load.count} {load.count === 1 ? 'course' : 'courses'}, {load.units}{' '}
        {load.units === 1 ? 'unit' : 'units'}.
        {clashCount > 0
          ? ` ${clashCount} schedule ${clashCount === 1 ? 'clash' : 'clashes'} detected.`
          : ' No schedule clashes.'}
      </p>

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
            <strong>Sample schedule:</strong> course offerings, sections, rooms, and meeting times are
            illustrative. Confirm official details with CIT–U before planning your enrolment.
          </p>
        </section>

        <ConflictNotice clashes={clashes} />

        <div className="planner-body" data-panel={panel}>
          <section className="catalog" id="catalog" aria-labelledby="catalog-heading">
            <div className="section-head">
              <h2 id="catalog-heading">Available courses</h2>
              <p className="section-note" role="status">
                {view === 'enrolled'
                  ? `${load.count} ${load.count === 1 ? 'course' : 'courses'} in your plan`
                  : `Showing ${visible.length} of ${courses.length}`}
              </p>
            </div>

            <p className="catalog-note">{catalog.note}</p>

            <div className="tools">
              <SearchField value={query} onChange={setQuery} />
              <div className="catalog-controls">
                <label className="catalog-select">
                  <span>Term</span>
                  <select
                    value={catalogId}
                    onChange={(event) => handleCatalog(event.target.value)}
                    aria-label="Choose which course set to plan"
                  >
                    {catalogs.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="catalog-select">
                  <span>Day</span>
                  <select
                    value={dayFilter}
                    onChange={(event) => setDayFilter(event.target.value as DayFilter)}
                    aria-label="Filter courses by day"
                  >
                    <option value="any">Any day</option>
                    {offeredDays.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="catalog-select">
                  <span>Sort</span>
                  <select
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                    aria-label="Sort courses"
                  >
                    <option value="code">Course code</option>
                    <option value="title">Course title</option>
                    <option value="units">Units (high to low)</option>
                    <option value="time">Start time</option>
                  </select>
                </label>
              </div>

              <div className="segmented" role="group" aria-label="Which courses to show">
                <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>
                  {view === 'all' ? <CheckIcon /> : null}
                  All courses
                </button>
                <button type="button" aria-pressed={view === 'enrolled'} onClick={() => setView('enrolled')}>
                  {view === 'enrolled' ? <CheckIcon /> : null}
                  In my load <span className="segmented-count">{load.count}</span>
                </button>
              </div>
            </div>

            {visible.length > 0 && (
              <ul className="course-grid">
                {visible.map((course) => (
                  <li key={course.id}>{cards.get(course.id)}</li>
                ))}
              </ul>
            )}

            {emptyPlan && (
              <div className="empty">
                <p className="empty-title">Nothing in your plan yet.</p>
                <p className="empty-hint">Add a course to start building your semester.</p>
                <button type="button" className="btn btn-brand" onClick={() => setView('all')}>
                  Browse all courses
                </button>
              </div>
            )}

            {noFilterMatches && (
              <div className="empty">
                <p className="empty-title">No courses match your filters.</p>
                <p className="empty-hint">
                  {filterSummary
                    ? `Nothing matched ${filterSummary}.`
                    : 'Try a course code, part of a title, a room, or a day like Thu.'}
                </p>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setQuery('');
                    setDayFilter('any');
                    setSortOrder('code');
                  }}
                >
                  Reset filters
                </button>
              </div>
            )}
          </section>

          <WeekSchedule week={week} count={load.count} />
        </div>
      </div>

      <SiteFooter />

      {cleared && (
        <div className="toast" role="status">
          <p>
            Removed {cleared.size} {cleared.size === 1 ? 'course' : 'courses'} from your load.
          </p>
          <button type="button" className="btn btn-toast" onClick={handleUndoClear} autoFocus>
            Undo
          </button>
          <button type="button" className="btn btn-toast" onClick={() => setCleared(null)}>
            Dismiss
          </button>
        </div>
      )}

      {!cleared && removedCourse && (
        <div className="toast" role="status">
          <p>
            Removed {removedCourse.code} · Undo
          </p>
          <button type="button" className="btn btn-toast" onClick={handleUndoRemove} autoFocus>
            Undo
          </button>
          <button type="button" className="btn btn-toast" onClick={() => setRemoved(null)}>
            Dismiss
          </button>
        </div>
      )}
    </main>
  );
}

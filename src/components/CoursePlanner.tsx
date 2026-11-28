'use client';

import { Children, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ALL_COURSES,
  CURRICULUM_SOURCE_NOTE,
  DEFAULT_TERM_ID,
  TERMS,
  coursesForTerm,
  getTerm,
  type TermId,
} from '@/data/curriculum';
import {
  clearLoad,
  getLastAction,
  getStoredTerm,
  restoreLoad,
  saveTerm,
  useStudyLoad,
} from '@/lib/enrollment';
import { matchesQuery } from '@/lib/search';
import {
  WEEKDAYS,
  buildWeek,
  countClashes,
  findConflicts,
  isScheduled,
  listClashes,
  meetingsOf,
  summarize,
} from '@/lib/schedule';
import ConflictNotice from './ConflictNotice';
import { CheckIcon } from './Icons';
import SearchField from './SearchField';
import { CourseGridSkeleton, LoadBarSkeleton, SkeletonStatus } from './Skeletons';
import SiteFooter from './SiteFooter';
import SiteHeader from './SiteHeader';
import StudyLoadBar, { type PlannerPanel } from './StudyLoadBar';
import UndoToast from './UndoToast';
import UnscheduledList from './UnscheduledList';
import WeekSchedule from './WeekSchedule';

export interface CoursePlannerProps {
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

/**
 * The planner. Everything it shows comes from `src/data/curriculum.ts`: the ten
 * terms, the subjects in each, and the placeholders it prints where the
 * university has not yet published a room, a section or a meeting time.
 */
export default function CoursePlanner({ children }: CoursePlannerProps) {
  /** Which academic term is on screen. The server renders the default term, so
   *  the first client render matches it and hydration cannot desync. */
  const [termId, setTermId] = useState<TermId>(DEFAULT_TERM_ID);
  const term = getTerm(termId);
  const courses = useMemo(() => coursesForTerm(termId), [termId]);

  const [query, setQuery] = useState('');
  const [view, setView] = useState<View>('all');
  const [dayFilter, setDayFilter] = useState<DayFilter>('any');
  const [sortOrder, setSortOrder] = useState<SortOrder>('code');
  const [panel, setPanel] = useState<PlannerPanel>('courses');
  /** The load as it was before "Clear load", kept so the action can be undone. */
  const [cleared, setCleared] = useState<ReadonlySet<string> | null>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const { ids, revision, hydrated } = useStudyLoad(termId);
  /* True only after the first client commit. The course grid must stay in the
   * server HTML — the page renders its cards with `.map()` on the server — so
   * the grid's skeleton is client-only, while the load bar's is not. */
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (cleared && ids.size > 0) setCleared(null);
  }, [ids, cleared]);

  /* The saved term is read after mount rather than in the initial state: the
   * server has no storage, so reading it during render would desync hydration.
   * An unknown id falls back to the default instead of leaving an empty term. */
  useEffect(() => {
    const saved = getStoredTerm();
    if (saved && TERMS.some((entry) => entry.id === saved)) setTermId(saved as TermId);
  }, []);

  /* Removing a course is announced once, then cleared by the toast's own timer. */
  useEffect(() => {
    const action = getLastAction();
    if (action?.type === 'remove') setRemoved(action.id);
    else setRemoved(null);
  }, [revision]);

  const load = useMemo(() => summarize(courses, ids), [courses, ids]);
  const conflicts = useMemo(() => findConflicts(courses, ids), [courses, ids]);
  const clashes = useMemo(() => listClashes(courses, ids), [courses, ids]);
  const week = useMemo(() => buildWeek(courses, ids, conflicts), [courses, ids, conflicts]);
  const clashCount = countClashes(conflicts);

  /** Planned courses with no announced time: counted, but not drawable. */
  const unscheduled = useMemo(
    () =>
      courses
        .filter((course) => ids.has(course.id) && !isScheduled(course))
        .sort((a, b) => a.code.localeCompare(b.code)),
    [courses, ids],
  );
  const scheduledCount = load.count - unscheduled.length;

  /**
   * Server-rendered cards, keyed by course id. The page maps `ALL_COURSES` in
   * order, so position lines up with the element.
   */
  const cards = useMemo(() => {
    const rendered = Children.toArray(children);
    return new Map(ALL_COURSES.map((course, index) => [course.id, rendered[index]]));
  }, [children]);

  const byId = useMemo(() => new Map(courses.map((course) => [course.id, course])), [courses]);

  /** Enables day filtering when this term has official or illustrative meeting data. */
  const hasAnySchedule = useMemo(() => courses.some(isScheduled), [courses]);
  const offeredDays = useMemo(
    () =>
      WEEKDAYS.filter((day) =>
        courses.some((course) => meetingsOf(course).some((meeting) => meeting.days.includes(day))),
      ),
    [courses],
  );

  const matches = useMemo(
    () => courses.filter((course) => matchesQuery(course, query)),
    [courses, query],
  );
  /* A specific day hides unscheduled courses — they meet on no day at all —
   * while "Any day" keeps them, because they are still part of the term. */
  const filtered = useMemo(
    () =>
      matches.filter(
        (course) =>
          dayFilter === 'any' ||
          meetingsOf(course).some((meeting) => meeting.days.includes(dayFilter)),
      ),
    [matches, dayFilter],
  );
  const visible = useMemo(() => {
    const selected = view === 'enrolled' ? filtered.filter((course) => ids.has(course.id)) : filtered;
    return [...selected].sort((a, b) => {
      if (sortOrder === 'title') return a.title.localeCompare(b.title);
      if (sortOrder === 'units') return b.units - a.units || a.code.localeCompare(b.code);
      if (sortOrder === 'time') {
        /* Unscheduled courses have no start time, so they sort last rather than
         * jumping to the top as a 0. */
        const aStart = meetingsOf(a)[0]?.start ?? Number.POSITIVE_INFINITY;
        const bStart = meetingsOf(b)[0]?.start ?? Number.POSITIVE_INFINITY;
        return aStart - bStart || a.code.localeCompare(b.code);
      }
      return a.code.localeCompare(b.code);
    });
  }, [view, filtered, ids, sortOrder]);

  const handleTerm = (next: TermId) => {
    setTermId(next);
    saveTerm(next);
    setQuery('');
    setDayFilter('any');
    setView('all');
    setCleared(null);
    setRemoved(null);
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
  /* Both empty states wait for hydration: before the stored load is read the
   * count is always 0, so "Nothing in your plan yet" would flash over a plan
   * that is in fact saved on the device. */
  const emptyPlan = hydrated && view === 'enrolled' && load.count === 0;
  const noFilterMatches = hydrated && visible.length === 0 && !emptyPlan;
  const filterSummary = [query.trim() ? `“${query.trim()}”` : null, dayFilter !== 'any' ? dayFilter : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <main id="top">
      <a className="skip-link" href="#catalog">
        Skip to courses
      </a>

      <SiteHeader active="planner" />

      {/* The bar is a skeleton until the saved load is read, so the figures do
          not jump from 0 to the real total. Same rows, same height, no shift. */}
      {!hydrated ? (
        <LoadBarSkeleton />
      ) : (
        <StudyLoadBar
          count={load.count}
          units={load.units}
          clashes={clashCount}
          onClear={handleClear}
          panel={panel}
          onPanelChange={setPanel}
        />
      )}
      {!hydrated && <SkeletonStatus label="Loading your saved course load" />}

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
            {term.label} curriculum. {hasAnySchedule ? 'Meeting times are loaded from your schedule.' : 'Rooms and meeting times to be announced.'}
          </p>
          <p className="data-note" role="note">
            Subjects and units come from the CIT-U BS Computer Engineering curriculum (2018-2019).
            {termId === 'y3-s1'
              ? ' The current-term meetings shown here are from the official schedule you provided; ES032 is placed in this term as requested.'
              : ' Schedule details not shown here remain TBA.'}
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

            <div className="tools">
              <SearchField value={query} onChange={setQuery} />

              <div className="catalog-controls">
                <label className="catalog-select">
                  <span>Term</span>
                  <select
                    value={termId}
                    onChange={(event) => handleTerm(event.target.value as TermId)}
                    aria-label="Choose which term to plan"
                  >
                    {TERMS.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="catalog-select" data-disabled={!hasAnySchedule || undefined}>
                  <span>Day</span>
                  <select
                    value={dayFilter}
                    disabled={!hasAnySchedule}
                    onChange={(event) => setDayFilter(event.target.value as DayFilter)}
                    aria-label="Filter courses by day"
                  >
                    <option value="any">{hasAnySchedule ? 'Any day' : 'No schedules yet'}</option>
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

                <div className="segmented catalog-toggle" role="group" aria-label="Which courses to show">
                  <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>
                    {view === 'all' ? <CheckIcon /> : null}
                    All courses
                  </button>
                  <button
                    type="button"
                    aria-pressed={view === 'enrolled'}
                    onClick={() => setView('enrolled')}
                  >
                    {view === 'enrolled' ? <CheckIcon /> : null}
                    In my load <span className="segmented-count">{load.count}</span>
                  </button>
                </div>
              </div>
            </div>

            {visible.length > 0 && (
              <ul className="course-grid">
                {visible.map((course) => (
                  <li key={course.id}>{cards.get(course.id)}</li>
                ))}
              </ul>
            )}

            {mounted && !hydrated && <CourseGridSkeleton />}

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

          <div className="planner-side">
            <WeekSchedule
              week={week}
              count={load.count}
              scheduled={scheduledCount}
              ready={hydrated}
            />
            <UnscheduledList courses={unscheduled} />
          </div>
        </div>
      </div>

      <SiteFooter />

      {cleared && (
        <UndoToast
          what={`${cleared.size} ${cleared.size === 1 ? 'course' : 'courses'} from your load`}
          onUndo={handleUndoClear}
          onDismiss={() => setCleared(null)}
        />
      )}

      {!cleared && removedCourse && (
        <UndoToast
          what={removedCourse.code}
          onUndo={handleUndoRemove}
          onDismiss={() => setRemoved(null)}
        />
      )}
    </main>
  );
}

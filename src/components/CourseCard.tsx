'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  coursesForTerm,
  meetsLabel,
  whereLabel,
  type Course,
  type Meeting,
  type TermId,
} from '@/data/curriculum';
import { hydrate, isSelected, setCourse, useStudyLoad } from '@/lib/enrollment';
import { courseSwatch, coursesClash, firstOverlap, formatRange, meetingsOf } from '@/lib/schedule';
import { AlertIcon, CheckIcon, MinusIcon, PlusIcon } from './Icons';

export interface CourseCardProps {
  /** Stable id, used as the React key in `page.tsx` and as the store key here. */
  id: string;
  code: string;
  title: string;
  units: number;
  lecUnits: number;
  labUnits: number;
  /** null until the university publishes a room. Never a guess. */
  room: string | null;
  section: string | null;
  /** null until the university publishes meeting times. */
  meetings: Meeting[] | null;
  /** True only for the clearly labelled illustrative schedule sample. */
  isExampleSchedule?: boolean;
  /** For an elective slot, the subjects that may fill it. */
  electiveOptions: { code: string; title: string }[];
  /** Which term this course belongs to, so the card can see its peers. */
  termId: TermId;
}

/**
 * A Client Component: it needs `useState` for its own Boolean and an `onClick`
 * handler, and Server Components can have neither.
 *
 * Each card owns an independent `useState(false)`, so adding one never touches
 * another. That Boolean is mirrored into the shared store, which is what the
 * study-load bar, the week view and the clash list read. `revision` keeps the
 * two in step: it is how a card learns that "Clear load" or "Undo" changed the
 * whole selection behind its back.
 */
export default function CourseCard({
  id,
  code,
  title,
  units,
  lecUnits,
  labUnits,
  room,
  section,
  meetings,
  isExampleSchedule = false,
  electiveOptions,
  termId,
}: CourseCardProps) {
  const { ids, revision } = useStudyLoad(termId);
  const [enrolled, setEnrolled] = useState(false);
  const [hint, setHint] = useState(false);
  const swatch = courseSwatch(code);

  /** The course as the data module knows it, so helpers get one shape. */
  const course = useMemo<Course>(
    () => ({
      id,
      termId,
      code,
      title,
      lecUnits,
      labUnits,
      units,
      room,
      section,
      meetings,
      isExampleSchedule,
      where: whereLabel(room, section),
      meets: meetsLabel(meetings),
      electiveOptions,
      prereq: [],
      coreq: [],
    }),
    [
      id,
      termId,
      code,
      title,
      lecUnits,
      labUnits,
      units,
      room,
      section,
      meetings,
      isExampleSchedule,
      electiveOptions,
    ],
  );

  useEffect(() => {
    hydrate(termId);
    setEnrolled(isSelected(id));
  }, [id, termId, revision]);

  /**
   * The server always renders "not enrolled" because it cannot see storage.
   * Transitions stay off until that first sync has painted, so a saved course
   * appears in the plan at once instead of animating in from the wrong state.
   */
  const [live, setLive] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setLive(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  /**
   * Which of the courses already in the load collide with this one. Derived
   * here from the active term and the shared selection, so the card stays
   * correct without the planner having to reach back into it.
   *
   * `coursesClash` is null-safe, so an unscheduled course simply never
   * collides — there is no published time for it to collide in.
   */
  const conflicts: Course[] = useMemo(
    () =>
      coursesForTerm(termId).filter(
        (other) => other.id !== id && ids.has(other.id) && coursesClash(course, other),
      ),
    [course, id, ids, termId],
  );

  const hasConflict = enrolled && conflicts.length > 0;
  const wouldClash = !enrolled && conflicts.length > 0;
  const showWouldClash = wouldClash && hint;
  const scheduled = meetingsOf(course).length > 0;
  const electiveLine =
    electiveOptions.length > 0
      ? `Options: ${electiveOptions.map((option) => option.code).join(', ')}`
      : null;

  return (
    <article
      className="course-card"
      data-enrolled={enrolled}
      data-clash={hasConflict}
      data-warn={wouldClash || undefined}
      data-live={live}
      data-scheduled={scheduled}
      style={
        {
          '--course-bar': swatch.bar,
          '--course-fill': swatch.fill,
          '--course-ink': swatch.ink,
        } as CSSProperties
      }
    >
      <div className="course-top">
        <p className="course-code">{code}</p>
        <p className="course-units">
          <span>{units}</span> {units === 1 ? 'unit' : 'units'}
        </p>
      </div>

      <h3 className="course-title">{title}</h3>

      {electiveLine && (
        <p className="course-options" title={electiveOptions.map((o) => `${o.code} — ${o.title}`).join('\n')}>
          {electiveLine}
        </p>
      )}

      <dl className="course-meta">
        <div>
          <dt>Where</dt>
          <dd className="course-where">
            <span className="course-where-text" data-tba={!scheduled || undefined}>
              {whereLabel(room, section)}
            </span>
            {!scheduled && <span className="meta-chip">TBA</span>}
          </dd>
        </div>
        <div>
          <dt>Meets</dt>
          <dd className="course-meets" data-tba={!scheduled || undefined}>
            {meetsLabel(meetings)}
          </dd>
        </div>
      </dl>

      {isExampleSchedule && (
        <p className="schedule-example-note">Example schedule only — not official.</p>
      )}

      <p className="course-kind">
        {labUnits > 0 ? `${lecUnits} lec · ${labUnits} lab` : `${lecUnits} lecture`}
      </p>

      {hasConflict && (
        <ul className="course-conflict" aria-label={`Schedule clashes for ${code}`}>
          {conflicts.map((other) => {
            const found = firstOverlap(course, other);
            const day = found?.overlap.days[0] ?? meetingsOf(other)[0]?.days[0] ?? '';
            const range = found
              ? formatRange(found.overlap.start, found.overlap.end)
              : other.meets;
            return (
              <li key={other.id}>
                <AlertIcon />
                <span>
                  Clashes with <strong>{other.code}</strong>
                  {` · ${day} ${range}`}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {showWouldClash && (
        <ul
          className="course-conflict course-conflict-preview"
          aria-label={`Adding ${code} would clash`}
        >
          {conflicts.map((other) => {
            const found = firstOverlap(course, other);
            const day = found?.overlap.days[0] ?? meetingsOf(other)[0]?.days[0] ?? '';
            const range = found
              ? formatRange(found.overlap.start, found.overlap.end)
              : other.meets;
            return (
              <li key={other.id}>
                <AlertIcon />
                <span>
                  Would clash with <strong>{other.code}</strong> on {day} {range}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="card-foot">
        <p className="course-state" data-enrolled={enrolled}>
          {enrolled ? (
            <>
              <CheckIcon />
              In your plan
              <span className="sr-only"> {code}</span>
            </>
          ) : (
            <>
              Available
              <span className="sr-only"> {code}</span>
            </>
          )}
        </p>

        <div className="card-action">
          {enrolled && (
            <span className="plan-units">
              +{units} {units === 1 ? 'unit' : 'units'}
            </span>
          )}
          {!enrolled ? (
            <button
              type="button"
              className="btn btn-outline"
              aria-pressed={false}
              data-warn={wouldClash || undefined}
              onMouseEnter={() => setHint(true)}
              onMouseLeave={() => setHint(false)}
              onFocus={() => setHint(true)}
              onBlur={() => setHint(false)}
              onClick={() => setCourse(id, true)}
            >
              <PlusIcon />
              <span>
                Add to plan
                <span className="sr-only"> {code}</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              aria-pressed={true}
              onClick={() => setCourse(id, false)}
            >
              <MinusIcon />
              <span>
                Remove
                <span className="sr-only"> {code}</span>
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

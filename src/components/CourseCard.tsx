'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { courses, type Course, type Meeting } from '@/data/courses';
import { hydrate, isSelected, setCourse, useStudyLoad } from '@/lib/enrollment';
import { courseSwatch, formatDays, formatRange, meetingsOverlap, overlapOf } from '@/lib/schedule';
import { AlertIcon, CheckIcon, MinusIcon, PlusIcon } from './Icons';

export interface CourseCardProps {
  /** Stable id, used as the React key in `page.tsx` and as the store key here. */
  id: string;
  code: string;
  title: string;
  units: number;
  section: string;
  meeting: Meeting;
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
export default function CourseCard({ id, code, title, units, section, meeting }: CourseCardProps) {
  const { ids, revision } = useStudyLoad();
  const [enrolled, setEnrolled] = useState(false);
  const [hint, setHint] = useState(false);
  const swatch = courseSwatch(code);

  useEffect(() => {
    hydrate();
    setEnrolled(isSelected(id));
  }, [id, revision]);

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
   * here from the static catalog and the shared selection, so the card stays
   * correct without the planner having to reach back into it.
   */
  const conflicts: Course[] = useMemo(
    () =>
      courses.filter(
        (other) => other.id !== id && ids.has(other.id) && meetingsOverlap(meeting, other.meeting),
      ),
    [id, meeting, ids],
  );

  const hasConflict = enrolled && conflicts.length > 0;
  const wouldClash = !enrolled && conflicts.length > 0;
  const showWouldClash = wouldClash && hint;

  return (
    <article
      className="course-card"
      data-enrolled={enrolled}
      data-clash={hasConflict}
      data-warn={wouldClash || undefined}
      data-live={live}
      style={
        {
          '--course-bar': swatch.bar,
          '--course-fill': swatch.fill,
          '--course-ink': swatch.ink,
        } as CSSProperties
      }
    >
      <div className="course-top">
        <h3 className="course-name">
          <span className="course-code">
            <span className="course-swatch" aria-hidden="true" />
            {code}
          </span>
          <span className="course-title">{title}</span>
        </h3>
        <p className="course-units">
          <span>{units}</span> {units === 1 ? 'unit' : 'units'}
        </p>
      </div>

      <dl className="course-meta">
        <div>
          <dt>Meets</dt>
          <dd>
            {formatDays(meeting.days)}, {formatRange(meeting.start, meeting.end)}
          </dd>
        </div>
        <div>
          <dt>Where</dt>
          <dd>
            {section ? `${meeting.room} · ${section}` : meeting.room}
          </dd>
        </div>
      </dl>

      {!enrolled && (
        <p className="course-status">
          <span className="status-dot" aria-hidden="true" />
          Available
        </p>
      )}

      {enrolled && (
        <p className="plan-units">
          +{units} {units === 1 ? 'unit' : 'units'}
        </p>
      )}

      {hasConflict && (
        <ul className="course-conflict" aria-label={`Schedule clashes for ${code}`}>
          {conflicts.map((other) => {
            const overlap = overlapOf(meeting, other.meeting);
            const day = overlap?.days[0] ?? other.meeting.days[0];
            const range = overlap
              ? formatRange(other.meeting.start, other.meeting.end)
              : formatRange(other.meeting.start, other.meeting.end);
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
        <ul className="course-conflict course-conflict-preview" aria-label={`Adding ${code} would clash`}>
          {conflicts.map((other) => {
            const overlap = overlapOf(meeting, other.meeting);
            const day = overlap?.days[0] ?? other.meeting.days[0];
            const range = overlap
              ? formatRange(overlap.start, overlap.end)
              : formatRange(other.meeting.start, other.meeting.end);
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
        {!enrolled ? (
          <button
            type="button"
            className="btn enroll enroll-add"
            aria-pressed={false}
            data-warn={wouldClash || undefined}
            onMouseEnter={() => setHint(true)}
            onMouseLeave={() => setHint(false)}
            onFocus={() => setHint(true)}
            onBlur={() => setHint(false)}
            onClick={() => setCourse(id, true)}
          >
            <span>
              Add to plan
              <span className="sr-only"> {code}</span>
            </span>
            {wouldClash ? <AlertIcon /> : <PlusIcon />}
          </button>
        ) : (
          <div className="plan-actions">
            <p className="plan-state">
              <CheckIcon />
              In your plan
              <span className="sr-only"> {code}</span>
            </p>
            <button type="button" className="btn enroll-remove" onClick={() => setCourse(id, false)}>
              <span>
                Remove
                <span className="sr-only"> {code}</span>
              </span>
              <MinusIcon />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

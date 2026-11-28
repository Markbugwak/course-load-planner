'use client';

import { useEffect, useMemo, useState } from 'react';
import { courses, type Course, type Meeting } from '@/data/courses';
import { hydrate, isSelected, setCourse, useStudyLoad } from '@/lib/enrollment';
import { formatDays, formatMeeting, formatRange, meetingsOverlap, overlapOf } from '@/lib/schedule';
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
 * Each card owns an independent `useState(false)`, so enrolling in one never
 * touches another. That Boolean is mirrored into the shared store, which is
 * what the study-load bar, the week view and the clash list read. `revision`
 * keeps the two in step: it is how a card learns that "Clear load" or "Undo"
 * changed the whole selection behind its back.
 */
export default function CourseCard({ id, code, title, units, section, meeting }: CourseCardProps) {
  const { ids, revision } = useStudyLoad();
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    hydrate();
    setEnrolled(isSelected(id));
  }, [id, revision]);

  /**
   * The server always renders "not enrolled" because it cannot see storage.
   * Transitions stay off until that first sync has painted, so a saved course
   * appears enrolled at once instead of animating in from the wrong state.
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

  return (
    <article className="course-card" data-enrolled={enrolled} data-clash={hasConflict} data-live={live}>
      <div className="course-top">
        <h3 className="course-name">
          <span className="course-code">{code}</span>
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

      <p className="course-status" data-on={enrolled}>
        {enrolled ? <CheckIcon /> : <span className="status-dot" aria-hidden="true" />}
        {enrolled ? 'In your study load' : 'Available to enroll'}
      </p>

      {enrolled && (
        <p className="active-load">
          <span className="active-load-badge">Active Load</span>
          <span className="active-load-units">+{units} {units === 1 ? 'unit' : 'units'}</span>
        </p>
      )}

      {hasConflict && (
        <ul className="course-conflict" aria-label={`Schedule clashes for ${code}`}>
          {conflicts.map((other) => {
            const overlap = overlapOf(meeting, other.meeting);
            return (
              <li key={other.id}>
                <AlertIcon />
                <span>
                  Overlaps <strong>{other.code}</strong>
                  {overlap
                    ? ` on ${formatDays(overlap.days)}, ${formatRange(overlap.start, overlap.end)}`
                    : ` (${formatMeeting(other.meeting)})`}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="card-foot">
        <button
          type="button"
          className="btn enroll"
          aria-pressed={enrolled}
          data-enrolled={enrolled}
          onClick={() => setCourse(id, !isSelected(id))}
        >
          <span>
            {/* Ternary switches the label between the two required states. The
                trailing code is screen-reader only: it keeps four identical
                visible labels tellable apart, and still contains the visible
                text, so WCAG 2.5.3 Label in Name holds. */}
            {enrolled ? 'Enrolled (Click to Drop)' : 'Enroll Now'}
            <span className="sr-only"> {code}</span>
          </span>
          {enrolled ? <MinusIcon /> : <PlusIcon />}
        </button>
      </div>
    </article>
  );
}

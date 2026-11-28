'use client';

import { useEffect, useState } from 'react';
import type { Course } from '@/data/courses';
import { hydrate, isSelected, setCourse, useStudyLoad } from '@/lib/enrollment';
import { formatDays, formatMeeting, formatRange, overlapOf } from '@/lib/schedule';
import { AlertIcon, CheckIcon, MinusIcon, PlusIcon } from './Icons';

export interface CourseCardProps {
  course: Course;
  /** Selected courses whose meeting time collides with this one. */
  conflicts: Course[];
}

export default function CourseCard({ course, conflicts }: CourseCardProps) {
  const { revision } = useStudyLoad();

  /**
   * Each card owns an independent `useState` for the state it renders, and
   * mirrors it into the shared store, which is what the study-load bar, the
   * schedule and the clash list read. `revision` keeps the two in step: it is
   * how a card learns that "Clear load" or "Undo" changed the whole selection.
   */
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    hydrate();
    setEnrolled(isSelected(course.id));
  }, [course.id, revision]);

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

  const hasConflict = enrolled && conflicts.length > 0;

  return (
    <article className="course-card" data-enrolled={enrolled} data-clash={hasConflict} data-live={live}>
      <div className="course-top">
        <h3 className="course-name">
          <span className="course-code">{course.code}</span>
          <span className="course-title">{course.title}</span>
        </h3>
        <p className="course-units">
          <span>{course.units}</span> {course.units === 1 ? 'unit' : 'units'}
        </p>
      </div>

      <dl className="course-meta">
        <div>
          <dt>Meets</dt>
          <dd>
            {formatDays(course.meeting.days)}, {formatRange(course.meeting.start, course.meeting.end)}
          </dd>
        </div>
        <div>
          <dt>Where</dt>
          <dd>
            {course.meeting.room} · {course.section}
          </dd>
        </div>
      </dl>

      <p className="course-status" data-on={enrolled}>
        {enrolled ? <CheckIcon /> : <span className="status-dot" aria-hidden="true" />}
        {enrolled ? 'In your study load' : 'Available to enroll'}
      </p>

      {hasConflict && (
        <ul className="course-conflict" aria-label={`Schedule clashes for ${course.code}`}>
          {conflicts.map((other) => {
            const overlap = overlapOf(course.meeting, other.meeting);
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
          onClick={() => setCourse(course.id, !isSelected(course.id))}
        >
          <span>
            {enrolled ? 'Drop course' : 'Enroll in course'}
            <span className="sr-only"> {course.code}</span>
          </span>
          {enrolled ? <MinusIcon /> : <PlusIcon />}
        </button>
      </div>
    </article>
  );
}

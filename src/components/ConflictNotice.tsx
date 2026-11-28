'use client';

import { setCourse } from '@/lib/enrollment';
import { formatDays, formatRange, type Clash } from '@/lib/schedule';
import { AlertIcon } from './Icons';

export interface ConflictNoticeProps {
  clashes: Clash[];
}

/**
 * Says plainly which two classes overlap, when, and for how long, and offers
 * the one thing a student can do about it: remove either class from the plan.
 */
export default function ConflictNotice({ clashes }: ConflictNoticeProps) {
  if (clashes.length === 0) return null;

  return (
    <section className="notice" id="clashes" aria-labelledby="clash-heading" tabIndex={-1}>
      <h2 id="clash-heading">
        <AlertIcon />
        {clashes.length === 1 ? 'Two of your classes overlap' : `${clashes.length} pairs of classes overlap`}
      </h2>

      <ul className="notice-list">
        {clashes.map(({ a, b, overlap }) => (
          <li key={`${a.id}-${b.id}`}>
            <p>
              <strong>{a.code}</strong> {a.title} and <strong>{b.code}</strong> {b.title} both meet on{' '}
              {formatDays(overlap.days)} from {formatRange(overlap.start, overlap.end)} (
              {overlap.end - overlap.start} min). Remove one to clear it.
            </p>
            <div className="notice-actions">
              {[a, b].map((course) => (
                <button
                  key={course.id}
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setCourse(course.id, false)}
                >
                  Remove {course.code}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

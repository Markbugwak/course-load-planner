'use client';

import type { CSSProperties } from 'react';
import { DEFAULT_TERM_ID, STANDARD_LOAD_UNITS, TERMS, coursesForTerm } from '@/data/curriculum';
import { useActiveTerm, useStudyLoad } from '@/lib/enrollment';
import { buildWeek, courseSwatch, findConflicts, isScheduled, loadStatus, summarize } from '@/lib/schedule';
import { blockBox, minHeight } from '@/lib/weekblocks';

const TERM_IDS = TERMS.map((term) => term.id);

/**
 * Live mini-preview on the landing page: unit meter plus a silhouette of the
 * week, so a return visit shows the saved load before opening the planner.
 *
 * The mini-week draws only courses that actually have a published meeting. With
 * none announced yet it shows an empty grid with a caption, rather than
 * inventing blocks to make the picture look busier.
 */
export default function LoadPreview() {
  const termId = useActiveTerm(TERM_IDS, DEFAULT_TERM_ID);
  const { ids, hydrated } = useStudyLoad(termId);
  const courses = coursesForTerm(termId);
  const load = summarize(courses, ids);
  const conflicts = findConflicts(courses, ids);
  const week = buildWeek(courses, ids, conflicts);
  const status = loadStatus(load.units, STANDARD_LOAD_UNITS);
  const percent = Math.min(100, Math.round((load.units / STANDARD_LOAD_UNITS) * 100));
  const scheduled = courses.some((course) => ids.has(course.id) && isScheduled(course));

  /* The picture is `aria-hidden`; this sentence is what a screen reader gets. */
  const summary = `${load.units} of ${STANDARD_LOAD_UNITS} units across ${load.count} ${
    load.count === 1 ? 'course' : 'courses'
  }.${scheduled ? '' : ' Meeting times are still to be announced.'}`;

  return (
    <aside className="landing-preview">
      <p className="landing-preview-kicker">{hydrated && load.count === 0 ? 'Your week' : 'Saved load'}</p>

      <p className="landing-preview-units" data-level={status.level}>
        <span className="landing-preview-total">
          {load.units}
          <span> / {STANDARD_LOAD_UNITS} units</span>
        </span>
        {hydrated && load.count === 0
          ? 'units in a standard load'
          : `${load.count} ${load.count === 1 ? 'course' : 'courses'}`}
      </p>

      <div
        className="landing-preview-meter"
        role="img"
        aria-label={summary}
        data-level={status.level}
        style={{ '--load': `${percent}%` } as CSSProperties}
      >
        <span />
      </div>

      <div
        className="landing-preview-week"
        aria-hidden="true"
        style={{ '--hours': (week.end - week.start) / 60 } as CSSProperties}
      >
        {week.days
          .filter((day) => day.day !== 'Sat')
          .map(({ day, items }) => (
            <div key={day} className="landing-preview-day">
              <span>{day.slice(0, 1)}</span>
              <div className="landing-preview-track">
                {items.map(({ course, meeting }) => {
                  const swatch = courseSwatch(course.code, meeting.tone);
                  const box = blockBox(meeting, week.start, week.end);
                  return (
                    <i
                      key={course.id}
                      style={
                        {
                          top: `${box.top}%`,
                          height: `${minHeight(box.height, 8)}%`,
                          background: swatch.bar,
                        } as CSSProperties
                      }
                    />
                  );
                })}
              </div>
            </div>
          ))}
      </div>

      <p className="landing-preview-caption">
        {scheduled ? 'Your planned week at a glance' : 'Times to be announced'}
      </p>
    </aside>
  );
}

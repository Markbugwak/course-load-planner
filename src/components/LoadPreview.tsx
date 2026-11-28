'use client';

import type { CSSProperties } from 'react';
import { courses, STANDARD_LOAD_UNITS } from '@/data/courses';
import { useStudyLoad } from '@/lib/enrollment';
import { buildWeek, courseSwatch, findConflicts, loadStatus, summarize } from '@/lib/schedule';
import { blockBox, minHeight } from '@/lib/weekblocks';

/**
 * Live mini-preview on the landing page: unit meter plus a silhouette of the
 * week, so a return visit shows the saved load before opening the planner.
 */
export default function LoadPreview() {
  const { ids, hydrated } = useStudyLoad();
  const load = summarize(courses, ids);
  const week = buildWeek(courses, ids, findConflicts(courses, ids));
  const status = loadStatus(load.units, STANDARD_LOAD_UNITS);
  const percent = Math.min(100, Math.round((load.units / STANDARD_LOAD_UNITS) * 100));

  return (
    <aside className="landing-preview" aria-hidden="true">
      <p className="landing-preview-kicker">{hydrated && load.count === 0 ? 'Your week' : 'Saved load'}</p>
      <p className="landing-preview-units" data-level={status.level}>
        <span className="landing-preview-total">
          {load.units}
          <span> / {STANDARD_LOAD_UNITS}</span>
        </span>
        {hydrated && load.count === 0
          ? 'units in a standard load'
          : `${load.count} ${load.count === 1 ? 'course' : 'courses'}`}
      </p>
      <div
        className="landing-preview-meter"
        data-level={status.level}
        style={{ '--load': `${percent}%` } as CSSProperties}
      >
        <span />
      </div>
      <div
        className="landing-preview-week"
        style={{ '--hours': (week.end - week.start) / 60 } as CSSProperties}
      >
        {week.days
          .filter((day) => day.day !== 'Sat')
          .map(({ day, items }) => (
            <div key={day} className="landing-preview-day">
              <span>{day.slice(0, 1)}</span>
              <div className="landing-preview-track">
                {items.map(({ course }) => {
                  const swatch = courseSwatch(course.code);
                  const box = blockBox(course.meeting, week.start, week.end);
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
    </aside>
  );
}

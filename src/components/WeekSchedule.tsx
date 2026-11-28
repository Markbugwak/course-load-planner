import type { CSSProperties } from 'react';
import {
  formatDays,
  formatRange,
  formatTime,
  meetingsOf,
  type Week,
} from '@/lib/schedule';
import { blockBox, trackPercent } from '@/lib/weekblocks';
import { AlertIcon } from './Icons';

export interface WeekScheduleProps {
  week: Week;
  /** Courses in the plan, scheduled or not. */
  count: number;
  /** Courses in the plan that have a published meeting time. */
  scheduled: number;
  /** False until the saved load has been read, so the empty copy does not flash. */
  ready: boolean;
}

/**
 * One structure, two placements. On wide screens the grid sits under the course
 * list at full width; on smaller screens it is a horizontally scrollable
 * timetable with sticky day headers. Blocks are positioned from exact start/end
 * minutes, and the visible range comes from the plan itself.
 *
 * A block carries only two lines — the code, then "room - section". The block's
 * position and height already say when the class runs, so repeating the time
 * inside it only competes for space. Everything else (full title, days, time
 * range, room, section) goes to the tooltip: the native `title` for hover, and
 * an `aria-describedby` popover so the same detail reaches a keyboard or screen
 * reader user on focus.
 */
export default function WeekSchedule({ week, count, scheduled, ready }: WeekScheduleProps) {
  const hasExample = week.days.some(({ items }) => items.some(({ course }) => course.isExampleSchedule));
  const hours: number[] = [];
  for (let minute = week.start; minute <= week.end; minute += 60) hours.push(minute);

  const emptyMessage =
    count === 0
      ? 'No classes yet. Add a course to see your week.'
      : 'Times for these courses are still to be announced.';

  return (
    <section className="week" id="week" aria-labelledby="week-heading">
      <div className="section-head">
        <h2 id="week-heading">Your week</h2>
        {hasExample ? (
          <p className="section-note">Example block for illustration only — not an official schedule.</p>
        ) : scheduled > 0 ? (
          <p className="section-note">Overlapping classes sit side by side and are marked.</p>
        ) : null}
      </div>

      {!ready ? null : scheduled === 0 ? (
        <p className="week-empty">{emptyMessage}</p>
      ) : (
        <div className="week-scroll">
          <div
            className="week-grid"
            style={
              {
                '--hours': (week.end - week.start) / 60,
                '--days': week.days.length,
              } as CSSProperties
            }
          >
            <div className="week-axis" aria-hidden="true">
              {hours.map((minute) => (
                <span
                  key={minute}
                  style={{ '--at': trackPercent(minute, week.start, week.end) } as CSSProperties}
                >
                  {formatTime(minute)}
                </span>
              ))}
            </div>

            {week.days.map(({ day, items }) => (
              <section
                key={day}
                className="week-day"
                data-empty={items.length === 0}
                aria-labelledby={`day-${day}`}
              >
                <h3 id={`day-${day}`}>{day}</h3>

                <ol className="week-track">
                  {items.map(({ course, meeting, lane, lanes, clash }) => {
                    const box = blockBox(meeting, week.start, week.end);
                    const detail = [
                      `${course.code} ${course.title}`,
                      `${formatDays(meeting.days)} ${formatRange(meeting.start, meeting.end)}`,
                      course.where,
                      ...(course.isExampleSchedule ? ['Example only — not an official schedule'] : []),
                    ].join(', ');
                    return (
                      <li
                        key={course.id}
                        className="week-block"
                        data-clash={clash}
                        data-example={course.isExampleSchedule || undefined}
                        data-lanes={lanes}
                        title={detail}
                        aria-describedby={`week-detail-${course.id}`}
                        tabIndex={0}
                        style={
                          {
                            '--top': box.top,
                            '--height': box.height,
                            '--lane': lane,
                            '--lanes': lanes,
                            '--course-bar': 'var(--maroon)',
                            '--course-fill': 'var(--maroon)',
                            '--course-ink': 'var(--surface)',
                          } as CSSProperties
                        }
                      >
                        <span className="week-head">
                          {clash && <AlertIcon />}
                          <span className="week-code">{course.code}</span>
                          {clash && <span className="sr-only"> (clashes)</span>}
                        </span>
                        <span className="week-time">
                          {formatRange(meeting.start, meeting.end)}
                        </span>
                        <span className="week-where">{course.where}</span>
                        {clash && (
                          <span className="week-clash-label" aria-hidden="true">
                            Clash
                          </span>
                        )}
                        <span className="week-detail" id={`week-detail-${course.id}`} role="tooltip">
                          {detail}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

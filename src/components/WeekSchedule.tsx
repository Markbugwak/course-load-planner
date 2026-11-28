import type { CSSProperties } from 'react';
import { courseSwatch, formatDays, formatRange, formatTime, type Week } from '@/lib/schedule';
import { blockBox, trackPercent } from '@/lib/weekblocks';
import { AlertIcon } from './Icons';

export interface WeekScheduleProps {
  week: Week;
  count: number;
  /** False until the saved load has been read, so the empty copy does not flash. */
  ready: boolean;
}

/**
 * One structure, two placements. On wide screens the grid sits under the course
 * list at full width; on smaller screens it is a horizontally scrollable
 * timetable with sticky day headers. Blocks are positioned from exact start/end
 * minutes.
 *
 * A block carries only two lines — the code, then "room - section". The block's
 * position and height already say when the class runs, so repeating the time
 * inside it only competes for space. Everything else (full title, days, time
 * range, room, section) goes to the tooltip: the native `title` for hover, and
 * an `aria-describedby` popover so the same detail reaches a keyboard or screen
 * reader user on focus.
 */
export default function WeekSchedule({ week, count, ready }: WeekScheduleProps) {
  const hours: number[] = [];
  for (let minute = week.start; minute <= week.end; minute += 60) hours.push(minute);

  return (
    <section className="week" id="week" aria-labelledby="week-heading">
      <div className="section-head">
        <h2 id="week-heading">Your week</h2>
        {count > 0 ? (
          <p className="section-note">Overlapping classes sit side by side and are marked.</p>
        ) : null}
      </div>

      {!ready ? null : count === 0 ? (
        <p className="week-empty">No classes yet. Add a course to see your week.</p>
      ) : (
        <div className="week-scroll">
          <div
            className="week-grid"
            style={{ '--hours': (week.end - week.start) / 60 } as CSSProperties}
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
                  {items.map(({ course, lane, lanes, clash }) => {
                    const swatch = courseSwatch(course.code);
                    const box = blockBox(course.meeting, week.start, week.end);
                    const { room } = course.meeting;
                    const detail = [
                      `${course.code} ${course.title}`,
                      `${formatDays(course.meeting.days)} ${formatRange(course.meeting.start, course.meeting.end)}`,
                      `${room} - ${course.section}`,
                    ].join(', ');
                    return (
                      <li
                        key={course.id}
                        className="week-block"
                        data-clash={clash}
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
                            '--course-bar': swatch.bar,
                            '--course-fill': swatch.fill,
                            '--course-ink': swatch.ink,
                          } as CSSProperties
                        }
                      >
                        <span className="week-head">
                          {clash && <AlertIcon />}
                          <span className="week-code">{course.code}</span>
                          {clash && <span className="sr-only"> (clashes)</span>}
                        </span>
                        <span className="week-where">
                          <span className="week-room">{room}</span>
                          <span className="week-section">{course.section}</span>
                        </span>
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

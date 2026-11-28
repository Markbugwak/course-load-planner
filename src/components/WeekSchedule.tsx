import type { CSSProperties } from 'react';
import { courseSwatch, formatRange, formatTime, type Week } from '@/lib/schedule';
import { AlertIcon } from './Icons';

export interface WeekScheduleProps {
  week: Week;
  count: number;
}

/**
 * One structure, two placements. On wide screens the grid sits in a sticky
 * side panel; on smaller screens it is a horizontally scrollable timetable
 * with sticky day headers. Blocks are positioned from exact start/end minutes.
 */
export default function WeekSchedule({ week, count }: WeekScheduleProps) {
  const span = week.end - week.start;
  const hours: number[] = [];
  for (let minute = week.start; minute <= week.end; minute += 60) hours.push(minute);

  const percent = (minute: number) => ((minute - week.start) / span) * 100;

  return (
    <section className="week" id="week" aria-labelledby="week-heading">
      <div className="section-head">
        <h2 id="week-heading">Your week</h2>
        {count > 0 ? (
          <p className="section-note">Overlapping classes sit side by side and are marked.</p>
        ) : null}
      </div>

      {count === 0 ? (
        <p className="week-empty">No classes yet. Add a course to see your week.</p>
      ) : (
        <div className="week-scroll">
          <div className="week-grid" style={{ '--hours': span / 60 } as CSSProperties}>
            <div className="week-axis" aria-hidden="true">
              {hours.map((minute) => (
                <span key={minute} style={{ '--at': percent(minute) } as CSSProperties}>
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
                    return (
                      <li
                        key={course.id}
                        className="week-block"
                        data-clash={clash}
                        data-lanes={lanes}
                        title={`${course.code} ${course.title}, ${formatRange(course.meeting.start, course.meeting.end)}, ${course.meeting.room}`}
                        style={
                          {
                            '--top': percent(course.meeting.start),
                            '--height': percent(course.meeting.end) - percent(course.meeting.start),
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
                          {clash && <span className="sr-only">(clashes)</span>}
                        </span>
                        <span className="week-title">{course.title}</span>
                        <span className="week-time">{formatRange(course.meeting.start, course.meeting.end)}</span>
                        <span className="week-room">{course.meeting.room}</span>
                        {clash && (
                          <span className="week-clash-label" aria-hidden="true">
                            Clash
                          </span>
                        )}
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

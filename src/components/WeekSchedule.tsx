import type { CSSProperties } from 'react';
import { formatRange, formatTime, type Week } from '@/lib/schedule';
import { AlertIcon } from './Icons';

export interface WeekScheduleProps {
  week: Week;
  count: number;
}

/**
 * One structure, two layouts. On wide screens each day is a column and classes
 * are positioned by time; on phones the same markup collapses into a plain
 * day-by-day agenda. Screen readers get the agenda either way.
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
        <p className="section-note">
          {count === 0
            ? 'Classes you enroll in appear here by day and time.'
            : 'Overlapping classes sit side by side and are marked.'}
        </p>
      </div>

      <div
        className="week-grid"
        data-empty={count === 0}
        style={{ '--hours': span / 60 } as CSSProperties}
      >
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

            {items.length > 0 && (
              <ol className="week-track">
                {items.map(({ course, lane, lanes, clash }) => (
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
                    {clash && <span className="week-clash-label" aria-hidden="true">Clash</span>}
                  </li>
                ))}
              </ol>
            )}

            {items.length === 0 && <div className="week-track" aria-hidden="true" />}
          </section>
        ))}
      </div>
    </section>
  );
}

import type { Course } from '@/data/curriculum';

export interface UnscheduledListProps {
  /** Planned courses that have no published meeting time. */
  courses: Course[];
}

/**
 * Planned courses with no announced time, listed under the week grid.
 *
 * They are real parts of the load — their units already count — so hiding them
 * from the grid without naming them would make the total look wrong. Each line
 * is code · title · units, and the note says why there is nothing to draw.
 */
export default function UnscheduledList({ courses }: UnscheduledListProps) {
  if (courses.length === 0) return null;

  return (
    <div className="unscheduled" id="unscheduled">
      <h3 className="unscheduled-title">Not yet scheduled</h3>
      <p className="unscheduled-note">
        Meeting times and rooms for these courses are still to be announced. Their units are
        already counted in your total.
      </p>
      <ul className="unscheduled-list">
        {courses.map((course) => (
          <li key={course.id}>
            <span className="unscheduled-code">{course.code}</span>
            <span className="unscheduled-name">{course.title}</span>
            <span className="unscheduled-units">
              {course.units} {course.units === 1 ? 'unit' : 'units'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

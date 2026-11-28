import type { Metadata } from 'next';
import CourseCard from '@/components/CourseCard';
import CoursePlanner from '@/components/CoursePlanner';
import { ALL_COURSES } from '@/data/curriculum';

export const metadata: Metadata = {
  title: 'Course load',
  description:
    'Select the courses you plan to take this semester, watch your unit total, and catch schedule clashes as you go.',
};

/**
 * Server Component. It owns the data and the list rendering; interactivity is
 * pushed down into the small `"use client"` cards, which is the split the
 * lecture deck asks for.
 *
 * `ALL_COURSES` is derived from the official CIT-U BS Computer Engineering
 * curriculum (2018 - 2019) in `src/data/curriculum.ts` — the single source of
 * subject codes, titles and units. Nothing here invents a room, a section or a
 * meeting time; until the university publishes them, the data carries `null` and
 * the cards print the TBA placeholders.
 *
 * `.map()` returns an array of `<CourseCard>` elements — one per subject, in
 * curriculum order — and React renders each in turn. `key={course.id}` is the
 * stable identity React uses to match a card to its course across re-renders, so
 * adding one card can never move another card's state. `code`, `title` and
 * `units` travel down as props.
 *
 * The planner receives those elements as `children` and decides which ones to
 * show, and in what order, as you switch term, search, filter and sort.
 */
export default function CoursesPage() {
  return (
    <CoursePlanner>
      {ALL_COURSES.map((course) => (
        <CourseCard
          key={course.id}
          id={course.id}
          code={course.code}
          title={course.title}
          units={course.units}
          lecUnits={course.lecUnits}
          labUnits={course.labUnits}
          room={course.room}
          section={course.section}
          where={course.where}
          meetings={course.meetings}
          scheduleCode={course.scheduleCode}
          scheduleTitle={course.scheduleTitle}
          electiveOptions={course.electiveOptions}
          termId={course.termId}
        />
      ))}
    </CoursePlanner>
  );
}

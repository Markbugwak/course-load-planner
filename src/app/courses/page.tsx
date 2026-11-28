import type { Metadata } from 'next';
import CourseCard from '@/components/CourseCard';
import CoursePlanner from '@/components/CoursePlanner';
import { allCatalogCourses, catalogs } from '@/data/courses';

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
 * `allCatalogCourses` covers every catalog the planner can switch between: the
 * four-object CIT-U CPE load from the final lab slide (`c1`–`c4`, the default)
 * and the official 3rd Year 1st Semester term used for testing. All are
 * declared in `src/data/courses.ts` so the logic tests import the same arrays
 * this page renders. Only the active catalog's cards are mounted, so the page
 * still shows exactly four cards on load.
 *
 * `.map()` returns an array of `<CourseCard>` elements — one per course — and
 * React renders each in turn. `key={course.id}` is the stable identity React
 * uses to match a card to its course across re-renders, so enrolling in one
 * card can never move another card's state. `code`, `title` and `units` travel
 * down as props.
 *
 * The planner receives those elements as `children` and decides which ones to
 * show, and in what order, as you search, filter and sort.
 */
export default function CoursesPage() {
  return (
    <CoursePlanner catalogs={catalogs}>
      {allCatalogCourses.map((course) => (
        <CourseCard
          key={course.id}
          id={course.id}
          code={course.code}
          title={course.title}
          units={course.units}
          section={course.section}
          meeting={course.meeting}
        />
      ))}
    </CoursePlanner>
  );
}

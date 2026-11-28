import type { Metadata } from 'next';
import CoursePlanner from '@/components/CoursePlanner';
import { courses } from '@/data/courses';

export const metadata: Metadata = {
  title: 'Course load',
  description:
    'Select the courses you plan to take this semester, watch your unit total, and catch schedule clashes as you go.',
};

export default function CoursesPage() {
  return <CoursePlanner courses={courses} />;
}

import type { Course } from '@/data/courses';

/** Lowercase and drop every space so "cpe 363" finds "CPE363". */
function squash(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

/**
 * A course matches when every word the student typed appears somewhere in its
 * code, title, section, room or meeting days. Words are matched independently,
 * so "arch thu" finds Computer Architecture on Thursdays.
 */
export function matchesQuery(course: Course, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  const haystack = squash(
    [
      course.code,
      course.title,
      course.section,
      course.meeting.room,
      course.meeting.days.join(' '),
    ].join(' '),
  );

  // A query typed with an internal space ("cpe 363") also matches as one token.
  const joined = squash(query);
  return haystack.includes(joined) || words.every((word) => haystack.includes(squash(word)));
}

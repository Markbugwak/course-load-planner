import type { Course } from '@/data/curriculum';

/** Lowercase and drop every space so "cpe 363" finds "CPE363". */
function squash(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '');
}

/**
 * The text a course is searchable by.
 *
 * `where` and `meets` are the same labels the card prints, and they already read
 * "GLE--- - H-" and "TBA" for an unscheduled subject — so searching "TBA" finds
 * every course with no published time, and "GLE" finds them by their placeholder
 * room, with no special-casing and no way for search and the card to drift.
 */
export function searchableText(course: Course): string {
  return [
    course.code,
    course.title,
    course.where,
    course.meets,
    course.scheduleCode ?? '',
    course.scheduleTitle ?? '',
    // A course can meet in more than one room/component, so index each meeting.
    // `?? []` keeps this null-safe for courses without a published schedule.
    ...(course.meetings ?? []).flatMap((meeting) => [
      meeting.room,
      meeting.component ?? '',
      meeting.days.join(' '),
    ]),
    ...course.electiveOptions.flatMap((option) => [option.code, option.title]),
  ].join(' ');
}

/**
 * A course matches when every word the student typed appears somewhere in its
 * code, title, room, section, meeting line or elective options. Words are
 * matched independently, so "arch thu" finds Computer Architecture on Thursdays.
 *
 * Null-safe by construction: an unscheduled course contributes its placeholder
 * labels rather than throwing on a null meeting.
 */
export function matchesQuery(course: Course, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;

  const haystack = squash(searchableText(course));

  // A query typed with an internal space ("cpe 363") also matches as one token.
  const joined = squash(query);
  return haystack.includes(joined) || words.every((word) => haystack.includes(squash(word)));
}

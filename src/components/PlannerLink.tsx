'use client';

import Link from 'next/link';
import { courses } from '@/data/courses';
import { useStudyLoad } from '@/lib/enrollment';
import { summarize } from '@/lib/schedule';
import { ArrowIcon } from './Icons';

/**
 * The landing call to action knows whether you already have a load, so a return
 * visit is one click rather than a rebuild from memory.
 */
export default function PlannerLink() {
  const { ids } = useStudyLoad();
  const load = summarize(courses, ids);

  if (load.count === 0) {
    return (
      <Link className="primary-link" href="/courses">
        Open planner
        <ArrowIcon className="primary-link-icon" />
      </Link>
    );
  }

  return (
    <Link className="primary-link" href="/courses">
      Resume your load
      <span className="primary-link-meta">
        {load.count} {load.count === 1 ? 'course' : 'courses'} · {load.units} units
      </span>
      <ArrowIcon className="primary-link-icon" />
    </Link>
  );
}

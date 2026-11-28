'use client';

import Link from 'next/link';
import { DEFAULT_TERM_ID, TERMS, coursesForTerm } from '@/data/curriculum';
import { useActiveTerm, useStudyLoad } from '@/lib/enrollment';
import { summarize } from '@/lib/schedule';
import { ArrowIcon } from './Icons';

const TERM_IDS = TERMS.map((term) => term.id);

/**
 * The landing call to action knows whether you already have a load, so a return
 * visit is one click rather than a rebuild from memory.
 *
 * The total is for the term you last planned, read in an effect rather than
 * during render — the server has no storage, and reading it while rendering
 * would desync hydration.
 */
export default function PlannerLink() {
  const termId = useActiveTerm(TERM_IDS, DEFAULT_TERM_ID);
  const { ids } = useStudyLoad(termId);
  const load = summarize(coursesForTerm(termId), ids);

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

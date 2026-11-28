import type { CSSProperties } from 'react';
import { STANDARD_LOAD_UNITS } from '@/data/courses';
import { loadStatus, type LoadStatus } from '@/lib/schedule';
import { AlertIcon } from './Icons';

export interface StudyLoadBarProps {
  count: number;
  units: number;
  /** Number of colliding course pairs, not the number of courses involved. */
  clashes: number;
  onClear: () => void;
}

function units(n: number): string {
  return `${n} ${n === 1 ? 'unit' : 'units'}`;
}

/** One sentence that says where the load stands, so colour is never the only cue. */
export function describeLoad({ level, remaining }: LoadStatus): string {
  switch (level) {
    case 'empty':
      return 'Enroll in a course to start your load';
    case 'under':
      return `${units(remaining)} left before the standard load`;
    case 'full':
      return 'Standard load reached';
    case 'over':
      return `${units(-remaining)} over the standard load. An overload permit is needed`;
  }
}

export default function StudyLoadBar({ count, units: total, clashes, onClear }: StudyLoadBarProps) {
  const status = loadStatus(total, STANDARD_LOAD_UNITS);
  const percent = Math.min(100, Math.round((total / STANDARD_LOAD_UNITS) * 100));
  const summary = describeLoad(status);

  return (
    <div className="load-bar">
      <div className="shell load-bar-inner">
        <p className="load-figures">
          <span className="load-total" data-level={status.level}>
            {total}
            <span className="load-of"> / {STANDARD_LOAD_UNITS} units</span>
          </span>
          <span className="load-count">
            {count === 0 ? 'No courses yet' : `${count} ${count === 1 ? 'course' : 'courses'}`}
          </span>
        </p>

        <p className="load-message" data-level={status.level}>
          {status.level === 'over' && <AlertIcon />}
          {summary}
        </p>

        <div className="load-actions">
          {clashes > 0 && (
            <a className="load-flag" href="#clashes">
              <AlertIcon />
              {clashes} {clashes === 1 ? 'clash' : 'clashes'}
            </a>
          )}

          {count > 0 && (
            <button type="button" className="btn btn-quiet" onClick={onClear}>
              Clear load
            </button>
          )}
        </div>
      </div>

      <div
        className="load-meter"
        aria-hidden="true"
        data-level={status.level}
        style={{ '--load': `${percent}%` } as CSSProperties}
      >
        <span />
      </div>

      <p className="sr-only" role="status">
        {`${count} ${count === 1 ? 'course' : 'courses'} in your study load, ${total} of ${STANDARD_LOAD_UNITS} units. ${summary}.`}
        {clashes > 0 ? ` ${clashes} schedule ${clashes === 1 ? 'clash' : 'clashes'}.` : ''}
      </p>
    </div>
  );
}

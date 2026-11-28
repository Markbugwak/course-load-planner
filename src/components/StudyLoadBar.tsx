import type { CSSProperties } from 'react';
import { STANDARD_LOAD_UNITS } from '@/data/courses';
import { loadStatus, type LoadStatus } from '@/lib/schedule';
import { AlertIcon } from './Icons';

export type PlannerPanel = 'courses' | 'week';

export interface StudyLoadBarProps {
  count: number;
  units: number;
  /** Number of colliding course pairs, not the number of courses involved. */
  clashes: number;
  onClear: () => void;
  panel: PlannerPanel;
  onPanelChange: (panel: PlannerPanel) => void;
}

function units(n: number): string {
  return `${n} ${n === 1 ? 'unit' : 'units'}`;
}

/** One sentence that says where the load stands, so colour is never the only cue. */
export function describeLoad({ level, remaining }: LoadStatus): string {
  switch (level) {
    case 'empty':
      return 'Add a course to start your plan';
    case 'under':
      return `${units(remaining)} left before the standard load`;
    case 'full':
      return 'Full standard load';
    case 'over':
      return `${units(-remaining)} over the standard load`;
  }
}

export default function StudyLoadBar({
  count,
  units: total,
  clashes,
  onClear,
  panel,
  onPanelChange,
}: StudyLoadBarProps) {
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
          {status.level === 'full' && <span className="load-ok" aria-hidden="true" />}
          {summary}
        </p>

        <div className="load-actions">
          <div className="segmented load-panel" role="group" aria-label="Planner view">
            <button
              type="button"
              aria-pressed={panel === 'courses'}
              onClick={() => onPanelChange('courses')}
            >
              Courses
            </button>
            <button type="button" aria-pressed={panel === 'week'} onClick={() => onPanelChange('week')}>
              Week
            </button>
          </div>

          {clashes > 0 && (
            <a className="load-flag" href="#clashes">
              <AlertIcon />
              {clashes} {clashes === 1 ? 'conflict' : 'conflicts'}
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
    </div>
  );
}

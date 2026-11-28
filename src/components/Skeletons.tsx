/**
 * Placeholder layout shown while the saved load is being read.
 *
 * The skeletons are sized to the real components they stand in for — same card
 * grid, same load-bar rows — so nothing shifts when the stored load arrives. They
 * are decorative: `aria-hidden`, with the surrounding region carrying `aria-busy`
 * and its own status text.
 *
 * Plain CSS shimmer, no dependency. `prefers-reduced-motion` drops the sweep and
 * leaves a flat low-contrast block.
 */

export interface CourseGridSkeletonProps {
  /** How many placeholder cards to draw. Defaults to the four the list opens on. */
  count?: number;
}

/** Stands in for `.course-grid`: code, title, two meta lines, button. */
export function CourseGridSkeleton({ count = 4 }: CourseGridSkeletonProps) {
  return (
    <ul className="course-grid course-grid-skeleton" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="skeleton-card">
          <span className="skeleton-line skeleton-code" />
          <span className="skeleton-line skeleton-title" />
          <span className="skeleton-line skeleton-meta" />
          <span className="skeleton-line skeleton-meta skeleton-short" />
          <span className="skeleton-line skeleton-button" />
        </li>
      ))}
    </ul>
  );
}

/** Stands in for the sticky `.load-bar`: figures, message, meter track. */
export function LoadBarSkeleton() {
  return (
    <div className="load-bar load-bar-skeleton" aria-hidden="true">
      <div className="shell load-bar-inner">
        <p className="load-figures">
          <span className="skeleton-line skeleton-figure" />
          <span className="skeleton-line skeleton-count" />
        </p>
        <p className="load-message">
          <span className="skeleton-line skeleton-message" />
        </p>
        <div className="load-actions">
          <span className="skeleton-line skeleton-action" />
        </div>
      </div>
      <div className="load-meter" data-level="empty">
        <span />
      </div>
    </div>
  );
}

/** The one line a screen reader hears while either skeleton is on screen. */
export function SkeletonStatus({ label }: { label: string }) {
  return (
    <p className="sr-only" role="status" aria-live="polite">
      {label}
    </p>
  );
}

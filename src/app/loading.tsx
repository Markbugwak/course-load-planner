import LogoMark from '@/components/LogoMark';

/**
 * Route-level fallback for slow client navigations.
 *
 * A trimmed version of the session splash — mark, wordmark and the maroon-to-gold
 * progress line, with no mini-week, because there is no saved load to draw here
 * and a route change should not replay the whole intro. The session splash owns
 * the first paint of `/`; this only appears if a route segment is still streaming.
 *
 * A server component: `LogoMark` is a plain SVG with no hooks, so nothing here
 * needs a client boundary.
 */
export default function Loading() {
  return (
    <div className="route-loading" role="status" aria-live="polite" aria-busy="true">
      <div className="route-loading-stack" aria-hidden="true">
        <p className="route-loading-mark">
          <LogoMark className="route-loading-logo" />
        </p>
        <p className="route-loading-title">Course Load Planner</p>
        <div className="route-loading-meter">
          <span />
        </div>
      </div>

      <p className="sr-only">Loading</p>
    </div>
  );
}

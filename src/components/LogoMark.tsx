/**
 * Brand mark for Course Load Planner.
 *
 * A maroon calendar with one gold enrolled block and a unit-load meter —
 * the same idea as the weekly timetable and the 22-unit bar. Colours are
 * the CIT–U tokens, not currentColor, so the mark reads on the maroon nav
 * band and on paper. Inline SVG (not an <img>) so it survives the GitHub
 * Pages basePath and stays crisp at 16px–48px.
 */
type LogoMarkProps = { className?: string };

export default function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      width="32"
      height="32"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#7a1225" />

      {/* Calendar page */}
      <rect x="11" y="13" width="42" height="33" rx="6" fill="none" stroke="#fff" strokeWidth="2.2" />

      {/* Binder rings */}
      <rect x="19" y="8" width="5" height="10.5" rx="2.5" fill="#e8b93b" stroke="#fff" strokeWidth="1.5" />
      <rect x="40" y="8" width="5" height="10.5" rx="2.5" fill="#e8b93b" stroke="#fff" strokeWidth="1.5" />

      {/* Header rule and course lines */}
      <path d="M11 23.5h42" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="15" y="16.2" width="12" height="1.6" rx="0.8" fill="#e8b93b" />
      <rect x="15" y="19.4" width="7.5" height="1.6" rx="0.8" fill="#e8b93b" />
      <rect x="24" y="19.4" width="5.5" height="1.6" rx="0.8" fill="#e8b93b" />

      {/* Enrolled check */}
      <rect x="43.6" y="15.6" width="6.4" height="6.4" rx="1.2" fill="none" stroke="#e8b93b" strokeWidth="1.45" />
      <path
        d="M45.1 18.7l1.5 1.5 2.7-2.9"
        fill="none"
        stroke="#e8b93b"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Timetable grid */}
      <path
        d="M21.5 25.2v19.6M31.5 25.2v19.6M41.5 25.2v19.6M13 33.2h38M13 40.6h38"
        fill="none"
        stroke="#fff"
        strokeWidth="1.65"
      />

      {/* One enrolled class */}
      <rect x="31.5" y="26.6" width="18.8" height="10.8" rx="2.4" fill="#e8b93b" />
      <rect x="34.4" y="29.4" width="13" height="1.55" rx="0.77" fill="#7a1225" />
      <rect x="34.4" y="32.6" width="9.5" height="1.55" rx="0.77" fill="#7a1225" />

      {/* Time ticks */}
      <rect x="13.6" y="27.6" width="6" height="1.35" rx="0.67" fill="#fff" />
      <rect x="13.6" y="35" width="6" height="1.35" rx="0.67" fill="#fff" />
      <rect x="13.6" y="42.2" width="6" height="1.35" rx="0.67" fill="#fff" />

      {/* Load gauge */}
      <path d="M12.2 58.2a7 7 0 0 1 14 0" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M19.2 58.2l4-5" fill="none" stroke="#e8b93b" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="19.2" cy="58.2" r="1.45" fill="#e8b93b" />

      {/* 22-unit meter */}
      <rect x="28.5" y="52.4" width="23.5" height="6.2" rx="3.1" fill="none" stroke="#fff" strokeWidth="1.5" />
      <rect x="30.2" y="53.6" width="5.8" height="3.8" rx="1.1" fill="#e8b93b" />
      <rect x="37.1" y="53.6" width="5.8" height="3.8" rx="1.1" fill="#e8b93b" />
      <rect x="44" y="53.6" width="5.8" height="3.8" rx="1.1" fill="#e8b93b" />
    </svg>
  );
}

import LoadPreview from '@/components/LoadPreview';
import LogoMark from '@/components/LogoMark';
import PlannerLink from '@/components/PlannerLink';
import SplashScreen from '@/components/SplashScreen';

export default function Home() {
  return (
    <main className="landing">
      {/* First view of the session only; it removes itself from the DOM after the
          handoff, and later loads in the same tab never render it. */}
      <SplashScreen />

      <div className="landing-main">
        <p className="landing-mark">
          <LogoMark className="logo-mark" />
          Course Load Planner
        </p>

        <p className="eyebrow">CIT–U · Computer Engineering</p>

        {/* tabindex="-1" so the splash can move focus here without adding a tab
            stop for keyboard users. */}
        <h1 tabIndex={-1}>
          Plan your semester.
          <br /> <em>One course at a time.</em>
        </h1>

        <p className="landing-copy">
          Pick your courses, watch your units against the standard 22-unit load, and see schedule
          clashes in your week before they reach the enrolment form.
        </p>

        <PlannerLink />

        <p className="landing-foot">Your load is saved on this device.</p>
      </div>

      <LoadPreview />
    </main>
  );
}

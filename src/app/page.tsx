import LoadPreview from '@/components/LoadPreview';
import LogoMark from '@/components/LogoMark';
import PlannerLink from '@/components/PlannerLink';
import SplashScreen from '@/components/SplashScreen';
import {
  ALL_COURSES,
  CURRICULUM_DEGREE,
  CURRICULUM_SOURCE_NOTE,
  STANDARD_LOAD_UNITS,
  TERMS,
  curriculumUnits,
} from '@/data/curriculum';

/**
 * Landing page. Every number in the copy below is derived from the curriculum
 * data rather than typed in, so a change to the sheet changes the page.
 */
export default function Home() {
  const total = curriculumUnits().total;

  /* Built as one string rather than as JSX interpolations, so the served HTML
   * reads as a sentence. Inline expressions make React split the text with
   * comment markers, which is fine for the browser and useless for anything
   * reading the page source. */
  const copy = `${ALL_COURSES.length} subjects across ${TERMS.length} terms, measured against a standard ${STANDARD_LOAD_UNITS}-unit load and ${total} units in total. Pick the ones you plan to take and see them side by side before they reach the enrolment form.`;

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

        <p className="eyebrow">CIT–U · {CURRICULUM_DEGREE.replace('BS ', '')}</p>

        {/* tabindex="-1" so the splash can move focus here without adding a tab
            stop for keyboard users. */}
        <h1 tabIndex={-1}>
          Plan your semester.
          <br /> <em>One course at a time.</em>
        </h1>

        <p className="landing-copy">{copy}</p>

        <PlannerLink />

        <p className="landing-foot">
          Your load is saved on this device. {CURRICULUM_SOURCE_NOTE}.
        </p>
      </div>

      <LoadPreview />
    </main>
  );
}

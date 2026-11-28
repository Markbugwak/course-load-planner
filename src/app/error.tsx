'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="status-page">
      <h1>
        Something went <em>wrong.</em>
      </h1>
      <p>The planner could not load. Your saved courses are untouched. Try again.</p>
      <button type="button" className="primary-link" onClick={reset}>
        Try again
      </button>
    </main>
  );
}

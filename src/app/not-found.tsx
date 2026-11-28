import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="status-page">
      <h1>
        Page not <em>found.</em>
      </h1>
      <p>That address does not lead anywhere in the planner.</p>
      <Link className="primary-link" href="/courses">
        Open planner
      </Link>
    </main>
  );
}

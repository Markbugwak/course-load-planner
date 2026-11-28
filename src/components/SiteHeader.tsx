import Link from 'next/link';

export type SiteSection = 'planner' | 'curriculum';

export interface SiteHeaderProps {
  /** Which section link to mark as the current page. */
  active?: SiteSection;
  /** Optional in-page jumps shown after the section links. */
  inPage?: { href: string; label: string }[];
}

const sections: { href: string; label: string; section: SiteSection }[] = [
  { href: '/courses', label: 'Planner', section: 'planner' },
  { href: '/curriculum', label: 'Curriculum', section: 'curriculum' },
];

/**
 * The maroon band and its navigation, shared by the planner and the curriculum
 * so both routes stay in step. It holds no state, so it renders on the server.
 */
export default function SiteHeader({ active, inPage = [] }: SiteHeaderProps) {
  return (
    <header className="nav-band">
      <div className="shell nav">
        <Link className="wordmark" href="/">
          <span className="wordmark-mark" aria-hidden="true">
            C/P
          </span>
          Course Load Planner
        </Link>
        <nav aria-label="Main">
          {sections.map((link) => (
            <a
              key={link.section}
              href={link.href}
              data-current={active === link.section || undefined}
              aria-current={active === link.section ? 'page' : undefined}
            >
              {link.label}
            </a>
          ))}
          {inPage.map((link) => (
            <a key={link.href} href={link.href} className="nav-inpage">
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

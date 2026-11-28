'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import LogoMark from './LogoMark';

export type SiteSection = 'planner' | 'curriculum';

export interface SiteHeaderProps {
  /** Which section link to mark as the current page. */
  active?: SiteSection;
}

const sections: { href: string; label: string; section: SiteSection }[] = [
  { href: '/courses', label: 'Planner', section: 'planner' },
  { href: '/curriculum', label: 'Curriculum', section: 'curriculum' },
];

/**
 * The maroon band and its navigation, shared by the planner and the curriculum
 * so both routes stay in step. Scroll-spy underlines "Your week" when that
 * section is in view on the planner.
 */
export default function SiteHeader({ active }: SiteHeaderProps) {
  const [weekInView, setWeekInView] = useState(false);
  const weekHref = active === 'planner' ? '#week' : '/courses#week';

  useEffect(() => {
    if (active !== 'planner') {
      setWeekInView(false);
      return;
    }

    const week = document.getElementById('week');
    if (!week) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setWeekInView(entry.isIntersecting && entry.intersectionRatio >= 0.25);
      },
      { rootMargin: '-20% 0px -40% 0px', threshold: [0, 0.25, 0.5, 1] },
    );

    observer.observe(week);
    return () => observer.disconnect();
  }, [active]);

  return (
    <header className="nav-band">
      <div className="shell nav">
        <Link className="wordmark" href="/">
          <LogoMark className="logo-mark" />
          Course Load Planner
        </Link>
        <nav aria-label="Main">
          {sections.map((link) => {
            const current = active === link.section && !(link.section === 'planner' && weekInView);
            return (
              <Link
                key={link.section}
                href={link.href}
                data-current={current || undefined}
                aria-current={current ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href={weekHref}
            className="nav-inpage"
            data-current={weekInView || undefined}
            aria-current={weekInView ? 'location' : undefined}
          >
            Your week
          </Link>
        </nav>
      </div>
    </header>
  );
}

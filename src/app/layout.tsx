import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

/* Self-hosted fonts: no third-party request, no render-blocking @import.
   Only the weights and styles the design actually uses are loaded. */
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Course Load Planner · CIT–U',
    template: '%s · Course Load Planner',
  },
  description:
    'Plan a semester at CIT–U: choose your courses, watch your unit total, and catch schedule clashes before they reach the enrolment form.',
  /**
   * The favicon lives in public/ rather than as `app/icon.svg`. Next's metadata
   * route loader writes the absolute file path into a single-quoted string, so
   * a project checked out under a path containing an apostrophe (for example
   * "C:\Mark's Projects\...") fails to compile with a parse error. Static files
   * in public/ skip that loader entirely.
   */
  applicationName: 'Course Load Planner',
  openGraph: {
    type: 'website',
    title: 'Course Load Planner · CIT–U',
    description:
      'Pick your courses, watch your units against the standard load, and see schedule clashes in your week.',
  },
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
  },
};

export const viewport: Viewport = {
  themeColor: '#f5f5f0',
  colorScheme: 'light',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

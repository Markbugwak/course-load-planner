import type { NextConfig } from 'next';

/**
 * Two build shapes from one config.
 *
 * `npm run build` stays a normal Next.js build so `next start` and the
 * production smoke tests keep working in CI.
 *
 * `npm run build:static` sets NEXT_STATIC_EXPORT=1 and emits a fully static
 * `out/` folder. `npm run build:pages` does the same with the GitHub Pages
 * basePath, which is required because the site is served from
 * https://<user>.github.io/<repo>/ rather than a domain root.
 */
const isStaticExport = process.env.NEXT_STATIC_EXPORT === '1';

/** Empty for a domain root; `/course-load-planner` under GitHub Pages. */
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: 'export' as const } : {}),
  ...(basePath ? { basePath } : {}),
  ...(isStaticExport
    ? {
        // GitHub Pages routes `/courses` to `courses/index.html`.
        trailingSlash: true,
        // No image optimiser on a static host.
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;

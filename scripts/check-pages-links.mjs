import { readFileSync } from 'node:fs';

const configuredBasePath = process.argv[2] ?? '';
const basePath = configuredBasePath === '/' ? '' : configuredBasePath.replace(/\/$/, '');
const routePath = (route) => `${basePath}/${route}/`;

const routes = [
  { file: 'out/courses/index.html', link: 'curriculum' },
  { file: 'out/curriculum/index.html', link: 'courses' },
];

let failed = false;
for (const { file, link } of routes) {
  const html = readFileSync(file, 'utf8');
  const expected = `href="${routePath(link)}"`;
  const ok = html.includes(expected);
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${file} links to ${routePath(link)}`);
  if (!ok) failed = true;
}

if (failed) process.exitCode = 1;

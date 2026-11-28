# Security Practices

## Dependency security
- Dependabot is configured to check npm packages and GitHub Actions weekly and open update pull requests.
- Review dependency update PRs and run the repository quality gate before merging.
- Run `npm audit` locally to inspect reported vulnerabilities. Use `npm audit --omit=dev` to focus on production dependencies.

## Repository safety
- Do not commit secrets, access tokens, credentials, or personal data.
- Keep GitHub Actions permissions scoped to the minimum needed.
- Review third-party action versions and dependency updates before merging.
- Treat the course catalog and student planner data as illustrative; this repository does not require account credentials or server-side student data.

## Reporting
Report suspected vulnerabilities privately through GitHub's repository security reporting feature, if enabled, rather than posting exploit details publicly.

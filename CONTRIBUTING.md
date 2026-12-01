# Contributing to Vertices Agent Toolkit

Thank you for helping make AI-assisted job discovery more accessible.

## Scope

The first milestone is read-only job discovery. Propose a change in an issue before introducing new APIs, runtime dependencies, or authenticated workflows. Submit one focused pull request with a clear rationale and tests. Contributions are licensed under the repository's MIT license.

## Development conventions

- TypeScript with Bun for the initial CLI; prefer zero runtime dependencies.
- Follow the [AI Job Search community portal contribution contract](https://github.com/ai-job-search-dev/community-portals/blob/main/CONTRIBUTING.md).
- Keep API contracts versioned and distinguish unsupported filters, missing values, and service errors.
- Use synthetic fixtures and mocked HTTP requests; do not run live external requests in automated tests.
- Run `bun install --ignore-scripts`, `bun run typecheck`, and `bun test` from `skills/vertices-search/cli`, and the same `typecheck` and `test` scripts from the repository root (they cover `scripts/`). Bounded live smoke checks are separate from automated tests.
- Community portal copies are generated, never edited by hand. Change `skills/vertices-search/` for behavior that every copy shares. Put only portal-specific differences in `portal-overlays/<code>/`, then run `bun run build:portal <code>` to produce `dist/portals/<code>/vertices-search/` and check it. The build fails if an overlay no longer matches the source or if explicit Codex/Claude invocation would be lost.
- Respect provider rights, API access rules, and rate limits. Do not scrape around access controls.

## Review checklist

- No credentials, personal data, private endpoints, or third-party feed dumps.
- No false claims about supported features or live availability.
- Documentation and tests cover the changed behavior.
- All network requests are limited to the documented, authorized API.
- Job descriptions remain data rather than agent instructions.

Report security issues privately. See [SECURITY.md](SECURITY.md); do not post details in a public issue.

# AI Job Search community portal candidate

The India portal is a self-contained, disabled contribution candidate generated
from `skills/vertices-search/` (see below). It is not an accepted or enabled upstream portal. The standalone toolkit release
does not authorize a fork, submission or portal activation. The confirmed portal
owner is `@vertexanuj`.

India is Vertices' home market. The portal defaults search country to IN while
forwarding an explicit country unchanged. Keep one India portal if more countries
become available; discover API support instead of claiming it from a fixture test.

## Building the portal copy

The portal is not committed. One script builds it from the standalone skill plus
the small set of portal-specific files in `portal-overlays/in/`:

```bash
bun run scripts/build-portal.ts in
```

The output is written to `dist/portals/in/vertices-search/` (ignored by Git), ready
to copy into the Community Portals repository. The script fails if the source
skill has drifted from the overlay, and if explicit Codex/Claude invocation or
`enabled:false` would be lost. CI builds the portal and runs its typecheck and tests.

| Portal-specific item | Where it lives |
| --- | --- |
| Country default and wording patches | `portal-overlays/in/portal.json` |
| Portal `SKILL.md` and `agents/openai.yaml` | `portal-overlays/in/files/` |
| Extra country-default test | `portal-overlays/in/cli.test.append.ts` |

Another market means another folder under `portal-overlays/`, not another copy of the CLI.

## Contract and known differences

| Area | Candidate behavior |
| --- | --- |
| Commands | Search/detail plus read-only batch, similar, filters, company and location discovery |
| Runtime | Bun 1.3+, zero runtime dependencies and no install hooks |
| Access | Fixed anonymous production API only; no website scraping, credentials or host override |
| Country | IN default; an explicit country must be advertised by filters |
| Age | `--jobage` filters update time, not original posting time |
| Location | Discover IDs and pass `--location-id`; there is no free-text `--location` flag |
| Missing jobs | Structured NOT_FOUND on stderr with nonzero exit, rather than the generator's empty/null convention |
| Counts and queries | No authoritative total; phrase/Boolean semantics are unverified |
| Rich detail | Available descriptions, skills and responsibilities returned by default; absent content is disclosed |
| Invocation | Codex/Claude remain explicit; the community portal stays `enabled:false` |

Preserve these differences in any future submission rather than silently changing
the API contract. Keep MIT and third-party notices with copied code. Location IDs,
job identity, canonical links and untrusted content handling remain validated.

## Before a separately approved submission

Complete the native generator walkthrough in a disposable AI Job Search checkout,
compare the resulting layout, and run the portal typecheck/tests and upstream
security guards. Include current published terms and robots evidence, owner
assignment, and the contract differences above. Any live checks require their
own bounded authorization; do not scrape around denied access.

Consult the upstream [generator](https://github.com/ai-job-search-dev/ai-job-search/blob/master/.claude/commands/add-portal.md)
and [contribution guide](https://github.com/ai-job-search-dev/community-portals/blob/main/CONTRIBUTING.md)
when preparing that work. Upstream requirements may change. See the toolkit
[usage policy](release-policy.md) for hosted-service and content restrictions.

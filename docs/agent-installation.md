# Agent toolkit installation

Toolkit publication remains pending Section 8A and release approval. Anonymous
production Agent REST is active; the six-request Bun smoke passed on December 1,
2026 without credentials. The current toolkit supports only that public API.

## Local checks

Requires Bun 1.3+ and Git. From the reviewed toolkit checkout:

```powershell
Set-Location skills/vertices-search/cli
bun install --ignore-scripts
bun run typecheck
bun test
bun run src/cli.ts --help
```

To check the generated community portal copy, see
[community-portal-preview.md](community-portal-preview.md#building-the-portal-copy).
Tests use synthetic fixtures and loopback HTTP timeout checks. No credentials or external
network access are required during tests. The CLI and tests remain self-contained
when copied into a skill directory.

## Anonymous production

After toolkit publication, use a clean shell without obsolete access settings.
The only API host is `https://api.verticeshq.com`; no environment selector,
token, credential header or access opt-in is supported. Obsolete settings fail
locally with BAD_CONFIGURATION before any request. The CLI does not fall back
to another host. Do not supply credentials or attempt to override the endpoint.

Run filters before choosing a work country; the December 1 smoke advertised IN.

```powershell
bun run src/cli.ts filters
bun run src/cli.ts search --country IN -q 'Java Developer' --limit 5
bun run src/cli.ts detail JOB_ID --format json
```

Replace JOB_ID with an ID returned by search. Detail and batch include available
rich content by default; search and similar stay metadata-only. Honor errors,
quotas and Retry-After. These examples are user-requested discovery, not a request
to enumerate the catalogue.

## Bounded operator acceptance

The separate acceptance script is `bun run smoke --after-activation`. It requires
explicit operator approval and makes at most six credential-free production
requests, with no retries. It verifies robots, IN filters/search, matching rich
detail, repeated cache reuse and invalid-input rejection before upstream work.
Do not run it periodically or against live services in CI. Empty samples and
missing content/cache evidence cannot pass acceptance.

## Agent installation and invocation

After toolkit publication, copy the complete `skills/vertices-search` directory
to `.agents/skills/vertices-search` for Codex/AI Job Search or
`.claude/skills/vertices-search` for Claude Code. Before publication, installation
is limited to authorized runtime testing. Discover the absolute skill path
rather than relying on the working directory. Bun must be on the agent shell PATH.

Preserve `enabled:false`, Codex `allow_implicit_invocation:false`, and Claude
`disable-model-invocation:true` for the first release. Invoke explicitly with
`$vertices-search` in Codex or `/vertices-search` in Claude Code. Never add
credentials to skill files or host configuration. Sanitization does not prove
model-level instruction isolation; all job content remains untrusted data.

The generated India portal candidate defaults search country to
IN; standalone search requires an explicit country. The community portal remains
disabled pending the generator walkthrough and separate submission approval.
See the [contribution comparison](community-portal-preview.md), confirmed owner
`@vertexanuj`, and [release policy](release-policy.md).

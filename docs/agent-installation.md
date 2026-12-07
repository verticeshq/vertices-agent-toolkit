# Agent toolkit installation

Anonymous production Agent REST is active and governed by Section 8A of the
Terms of Use. A six-request Bun smoke passed on December 1, 2026 without
credentials. The toolkit supports only that public API.

## Standalone CLI

When a release includes CLI assets, download the archive and matching
`.sha256` file from [GitHub Releases](https://github.com/verticeshq/vertices-agent-toolkit/releases).
Choose Windows x64, macOS arm64 (Apple Silicon), macOS x64 (Intel), or Linux
x64. Verify the archive's SHA-256 hash, then extract it and run from that
directory.

```bash
./vertices --version
./vertices filters
./vertices search -q "Java Developer" --country IN --limit 5
```

On Windows, use `.\vertices.exe` in PowerShell. Add the extracted directory
to your PATH to use the `vertices` command from anywhere.

### Build release archives

The **CLI packages** GitHub Actions workflow builds archives and checksums.
Run it on the commit you intend to release. Download the four platform
artifacts and attach the archives and their checksum files to a draft release
whose tag matches the CLI manifest version, such as `v0.3.1`. The automated
checks exercise the executable offline. Before publishing, use the compiled
CLI to run `filters` and one search against the advertised country.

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

Use a clean shell without obsolete access settings.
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

### Install using the skills CLI

Requires Node.js 22.20+ with `npx`, Git and Bun 1.3+ on the agent shell PATH.
Run from the intended project directory:

```bash
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search
```

Or select one host explicitly:

```bash
# Codex (copy mode tested on Windows)
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search -a codex --copy
# Claude Code (project-local runtime verified on Windows)
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search -a claude-code --copy
```

Review the installer selection and restart the agent if needed. Installation is project-scoped by default. The bundled CLI does not require `bun install` for runtime execution; development checks use dev dependencies. The installer fetches from GitHub, independent of public skills.sh indexing.

### Verify and maintain the installation

```bash
npx skills list
npx skills check
npx skills update vertices-search -p
npx skills remove vertices-search
```

Use these commands individually as needed, from the project where the skill is installed. Review changes before updating; removal is optional and removes the selected skill from this project. See the [upstream CLI reference](https://github.com/vercel-labs/skills/blob/main/docs/commands.md) for scopes and options. These maintenance commands follow upstream documentation; update and removal were not exercised in the December 2 test.

For Codex, verify `.agents/skills/vertices-search/SKILL.md`, `agents/openai.yaml`, `cli/src/cli.ts` and `url-reference.md` (the latter three relative to the installed skill directory). Run `bun run .agents/skills/vertices-search/cli/src/cli.ts --help` as a network-free check. For Claude Code, use the corresponding `.claude/skills/vertices-search/` path and verify the supplied explicit-invocation metadata.

### Manual installation fallback

Copy the complete `skills/vertices-search` directory
to `.agents/skills/vertices-search` for Codex/AI Job Search or
`.claude/skills/vertices-search` for Claude Code. Discover the absolute skill path
rather than relying on the working directory. Bun must be on the agent shell PATH.

Preserve `enabled:false`, Codex `allow_implicit_invocation:false`, and Claude
`disable-model-invocation:true` for the first release. Invoke explicitly with
`$vertices-search` in Codex or `/vertices-search` in Claude Code. Never add
credentials to skill files or host configuration. Sanitization does not prove
model-level instruction isolation; all job content remains untrusted data.

### December 2, 2026 installation validation

A fresh Windows project reported `vertices-search` in `npx skills list` with source `verticeshq/vertices-agent-toolkit`. Codex explicitly invoked the installed skill, resolved the project skill path and executed `--help` without network access (exit 0). Production checks used Bun 1.4.5 and explicit host approval where needed.

| Operation | Observed command wall time | Outcome |
| --- | ---: | --- |
| Filters | 0.430 s | Exit 0; IN advertised |
| Data Analyst search (IN, 0-2 years, 7-day updates) | 1.933 s | Exit 0; four listings |
| Batch detail (three distinct IDs) | 1.441 s | Exit 0; three usable records, no missing IDs |

The agent excluded senior roles and distinguished confirmed experience requirements from missing experience data. One result explicitly supported experience within the requested range; another relevant role had unconfirmed experience. The search filter alone did not establish eligibility. An initial command-runner attempt had no output and was stopped; subsequent isolated checks passed. The cause of the initial stall was not established. The [direct skills.sh listing](https://www.skills.sh/verticeshq/vertices-agent-toolkit/vertices-search) was visible in the operator's browser, but public search with `npx skills find vertices-search --owner verticeshq` returned no matches on the test date. Independent listing retrieval was inconclusive. Direct installation provenance is verified for both Codex and Claude Code; public search indexing and update/removal execution are not. No claims of Copilot or OpenCode runtime verification are made.

#### Claude Code live validation

A separate Windows project invoked `/vertices-search` explicitly and executed the bundled CLI using an absolute path under `.claude/skills/vertices-search/`. The operator subsequently ran `npx skills list` from the Claude test project, confirming `vertices-search` as a project skill for Claude Code with source `verticeshq/vertices-agent-toolkit`.

| Operation | Observed agent duration | Outcome |
| --- | ---: | --- |
| Help (no network) | 11 s | Exit 0 |
| Production filters | 10 s | Exit 0; IN advertised; no permission prompt reported |
| Marketing internship search and batch | 38 s | Two pages, 12 listings; four shortlisted details in one batch |

These are agent durations, not individual CLI wall times. The filters timer was unavailable. Search found three internship matches and one weaker contractor role; the agent disclosed that distinction, missing workplace and experience fields, unspecified skill metadata provenance, and canonical job links. A third page was available but not searched. The run validates live search and batch execution, not completeness of results or strict enforcement of employment and relevance filters.

### Host execution approvals

Codex and Claude Code may ask for permission to execute the bundled CLI or access
the network. In the December 1, 2026 Codex demonstration, the initial
`filters` request returned `NETWORK_ERROR`; an explicitly approved execution
then succeeded. If the host offers an approval prompt, review the exact CLI
command and approve only the intended request. If approval is denied or no
supported approval is offered, stop and report the error. Do not disable sandbox
controls, grant blanket permissions, change hosts or introduce credentials.

For multiple job details, prefer a bounded batch of distinct validated IDs over
separate requests. This can reduce calls and approval prompts, but the host
still controls whether approval is required.

The generated India portal candidate defaults search country to
IN; standalone search requires an explicit country. The community portal remains
disabled pending the generator walkthrough and separate submission approval.
See the [contribution comparison](community-portal-preview.md), confirmed owner
`@vertexanuj`, and [release policy](release-policy.md).

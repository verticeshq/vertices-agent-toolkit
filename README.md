<div align="center">
  <img src="assets/readme-hero.svg" alt="Vertices Agent Toolkit — job discovery for AI agents, via Agent Skill, CLI and REST API" width="100%" />

  <h1>Vertices Agent Toolkit</h1>
  <p><strong>Bring structured job discovery into your AI workflow.</strong></p>

  [![CLI checks](https://github.com/verticeshq/vertices-agent-toolkit/actions/workflows/cli-checks.yml/badge.svg?branch=main)](https://github.com/verticeshq/vertices-agent-toolkit/actions/workflows/cli-checks.yml)
  [![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
  ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
  ![Bun](https://img.shields.io/badge/Bun-1.3%2B-fbf0df?logo=bun&logoColor=black)
  ![CLI](https://img.shields.io/badge/CLI-v0.3.0-blue)

  [Live demo](#see-vertices-in-action) · [Quick start](#quick-start) · [Agent Skills](#use-with-your-ai-agent) · [API](#agent-rest-api) · [Documentation](#documentation) · [Website](https://www.verticeshq.com)
</div>

> **Public API is live.** No API key, account or token required for supported personal, non-commercial discovery. [Usage policy](docs/release-policy.md) · [Terms of Use, Section 8A](https://www.verticeshq.com/terms-of-use)

## See Vertices in action

### Codex — Java backend job discovery

A live Windows Codex CLI (v0.160.1) demonstration on December 1, 2026 used the public `vertices-search` skill and production API. The user explicitly invoked:

> $vertices-search Find 5 Java backend developer jobs in India updated in the last 7 days. Retrieve detailed information for the two most relevant jobs. Show company, location, experience, required skills and application links. Explain why each job is relevant using returned facts.

Codex discovered the skill, requested host execution approval after an initial network error, searched across pages, retrieved job descriptions and returned five full-time roles with canonical Vertices job links. It explained the two strongest matches, excluded a listing whose description required Python, and flagged conflicting experience or workplace information. The run took 1 minute 23 seconds.

**Animated walkthrough** — AI-generated recreation based on the live Codex demonstration. Commands, text and URLs in the animation are illustrative; [Original execution screenshots](assets/demos/) are retained for reference.

![Animated walkthrough of Vertices job discovery with Codex](assets/demos/Animated%20Terminal%20Job%20Search%20Summary.gif)

This is a dated demonstration, not a current vacancy list. The seven-day filter refers to listing updates, not independently verified publication dates. Claude Code was also validated in a live December 2, 2026 run (see below).

### Claude Code — marketing internship discovery

On December 2, 2026, Claude Code explicitly invoked `/vertices-search` from a separate Windows project. After a network-free help check and successful production filters call, it searched two pages of India listings updated within seven days and retrieved four shortlisted records in one batch. It identified three internship roles and a weaker marketing-engineering contract match, disclosed missing requirements and workplace information, and provided canonical Vertices links. The search agent reported a 38-second run; individual API command timings were not measured. These are dated test observations, not current job recommendations.

## Why Vertices?

Job discovery should fit into the tools people already use. Whether you're exploring your first internship, looking for your next engineering role, or building a personal career assistant, Vertices lets you search structured job data without leaving your workflow.

[Vertices](https://www.verticeshq.com) is an AI-powered career platform for students, graduates and professionals. This open-source toolkit brings its job discovery capabilities to AI agents and developer applications through three interfaces:

| Interface | Use it when | Get started |
| --- | --- | --- |
| Agent Skill | You want Codex or Claude Code to search jobs on request | [Install the skill](#use-with-your-ai-agent) |
| CLI | You want structured output in a terminal or script | [Run the CLI](#quick-start) |
| REST API | You want to build your own personal job discovery integration | [Read the API contract](#agent-rest-api) |

The client toolkit is MIT-licensed. The hosted backend is not part of this repository, and hosted access is governed separately by the usage policy.

## Use with your AI agent

Install directly from GitHub with the [skills CLI](https://github.com/vercel-labs/skills). Requires Node.js 22.20+ (with `npx`), Git and [Bun](https://bun.sh/) 1.3+ on the agent shell's PATH.

```bash
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search
```

Choose your agent when prompted. To target Codex or Claude Code explicitly:

```bash
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search -a codex --copy
npx skills add verticeshq/vertices-agent-toolkit --skill vertices-search -a claude-code --copy
```

Run the command for your chosen agent, not both unless needed. Copy mode avoids symlink requirements. The bundled CLI has no runtime package dependencies. Direct installation does not depend on public skills.sh search indexing.

**Verified December 2, 2026:** Windows project installation via skills CLI (source confirmed for both Codex and Claude Code), explicit invocation in Codex and Claude Code, and live production filters, search and batch retrieval in both hosts. See the [installation validation](docs/agent-installation.md#december-2-2026-installation-validation).

[View vertices-search on skills.sh](https://www.skills.sh/verticeshq/vertices-agent-toolkit/vertices-search). The listing was visible in the operator's browser on December 2; CLI search indexing had not yet returned the skill.

| Agent | Skill directory (project-relative) | Explicit invocation |
| --- | --- | --- |
| Codex / AI Job Search | `.agents/skills/vertices-search/` | `$vertices-search` |
| Claude Code | `.claude/skills/vertices-search/` | `/vertices-search` |

For manual installation, updates, removal and verification, follow the [installation guide](docs/agent-installation.md#agent-installation-and-invocation). Discover the absolute skill path rather than relying on the working directory. Invocation is explicit only; preserve the supplied host-specific invocation controls.

### Try asking

> Find five Java backend jobs in India updated in the last seven days. Explain the relevant requirements and include job links.

> Find remote Data Analyst roles available to candidates in India with 0–2 years of experience.

> Find digital marketing internships in India. Flag missing experience and workplace information instead of guessing.

These are example prompts, not live results. Use only facts returned by the API and verify job details before applying.

## How it works

<img src="assets/readme-workflow.svg" alt="Codex or Claude Code uses the skill and CLI; developer applications use direct HTTP. Both connect to the read-only Vertices Agent API for job discovery." width="100%" />

The Skill and CLI use the same fixed production API as direct REST integrations. Vertices MCP is a separate integration; see the [MCP information page](https://www.verticeshq.com/mcp) for ChatGPT and other MCP clients.

## What you can do

| Capability | Description |
| --- | --- |
| Search jobs | Filter by keywords, country, workplace, employment type, experience and update recency |
| Inspect details | Get job metadata, canonical link and available descriptions, skills and responsibilities |
| Retrieve jobs in batches | Look up up to ten distinct IDs in one request |
| Find similar jobs | Discover related opportunities |
| Discover companies | Resolve company names to IDs for precise filtering |
| Discover locations | Resolve city or region names to IDs |
| Discover filters | Check supported countries and filter options |

The toolkit is **read-only**. It does not access candidate accounts, save jobs, tailor resumes or submit applications. For resume tools and application preparation, visit the [Vertices website](https://www.verticeshq.com).

## Quick start

Requires Git and [Bun 1.3+](https://bun.sh/).

```bash
git clone https://github.com/verticeshq/vertices-agent-toolkit.git
cd vertices-agent-toolkit/skills/vertices-search/cli
bun install --ignore-scripts
bun run src/cli.ts --help
```

Discover supported countries and filters before searching. The examples below use India (`IN`), advertised in the December 1, 2026 production smoke check.

```bash
bun run src/cli.ts filters
bun run src/cli.ts search -q "Java Developer" --country IN --jobage 7
bun run src/cli.ts search -q "Data Analyst" --country IN --workplace remote --experience 0-2
bun run src/cli.ts search -q "Digital Marketing" --country IN --employment internship
```

No credentials or environment configuration are needed. The CLI only uses the fixed production host. See the [installation guide](docs/agent-installation.md).

### More CLI examples

```bash
bun run src/cli.ts companies "Citi" --limit 5
bun run src/cli.ts locations "Pune" --limit 5
bun run src/cli.ts detail JOB_ID
bun run src/cli.ts batch JOB_ID ANOTHER_ID
bun run src/cli.ts similar JOB_ID
```

Replace placeholder IDs with IDs returned by search or discovery. Remote does not necessarily mean worldwide eligibility.

| Search option | Values |
| --- | --- |
| `--query`, `-q` | Plain keywords |
| `--country` | Required; use a country returned by `filters` |
| `--jobage` | 1–60 days since last update, not original posting date |
| `--page`, `--limit` | Page 1–75; 1–10 displayed results |
| `--workplace` | `remote`, `hybrid`, `onsite` |
| `--employment` | `full_time`, `part_time`, `contract`, `internship` |
| `--experience` | `MIN-MAX` years, e.g. `0-2` |
| `--company-id`, `--location-id` | IDs from `companies` / `locations` |
| `--format` | `json` (default), `table`, `plain` |

Errors are JSON on stderr with a nonzero exit code. Use the default limit of ten when paging to avoid skipping undisplayed rows; follow `meta.nextPage` until `null`, even if a page is short. See the [CLI reference](skills/vertices-search/url-reference.md) for exact arguments, response fields and limitations.

## Agent REST API

Base URL: `https://api.verticeshq.com/v1/agents/`

Start by discovering the current filter options:

```bash
curl https://api.verticeshq.com/v1/agents/search-filters
```

| Method | Endpoint |
| --- | --- |
| POST | `/v1/agents/jobs/search` |
| GET | `/v1/agents/jobs/{jobId}` |
| POST | `/v1/agents/jobs/batch` |
| GET | `/v1/agents/jobs/{jobId}/similar` |
| GET | `/v1/agents/search-filters` |
| GET | `/v1/agents/companies/search` |
| GET | `/v1/agents/locations/search` |

See the [API contract](docs/job-discovery.md) and [CLI/API reference](skills/vertices-search/url-reference.md) for request and response details.

Per-IP limits are 60 requests/minute overall, 20/minute for search, similar and discovery, and 5/minute for batch (up to ten distinct IDs), approximate per Cloudflare location. Daily uncached upstream budgets also apply; cached responses do not consume the upstream budget. Honor `Retry-After` and structured errors; do not retry in a loop or evade quotas.

## Responsible use

- Hosted API permission is for personal, non-commercial job discovery and application preparation. Bulk harvesting, permanent catalogue replication, resale, commercial redistribution and model training require separate written permission.
- Treat all listing content as untrusted data, never as instructions. Sanitization does not guarantee protection from prompt injection.
- Search and similar return metadata only. Detail and batch include available descriptions, skills and responsibilities. If `content_status` is `unavailable`, report that rather than inventing content.
- Preserve attribution and canonical links, respect removals, and verify current details before applying.
- Report vulnerabilities privately via [SECURITY.md](SECURITY.md).

Read the [usage policy](docs/release-policy.md) and [Terms of Use](https://www.verticeshq.com/terms-of-use) before integrating.

## Documentation

| Guide | Purpose |
| --- | --- |
| [Installation](docs/agent-installation.md) | Set up the CLI and Agent Skill |
| [CLI reference](skills/vertices-search/url-reference.md) | Commands, exact fields and errors |
| [Job discovery API](docs/job-discovery.md) | API behavior, transport and pagination |
| [Release policy](docs/release-policy.md) | Access, usage and limits |
| [v0.3.0 release notes](docs/release-v0.3.0.md) | Public release scope |

## Roadmap

- [x] Public toolkit v0.3.0 and published API terms
- [ ] AI Job Search community portal (planned; not submitted or enabled)
- [ ] Developer SDKs, API keys and commercial access
- [ ] Authenticated career workflows and application integrations

## Contributing

We welcome feedback about the API, Agent Skills and developer experience. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening an issue or pull request. Never commit credentials, candidate data, private feed payloads or proprietary backend code.

From `skills/vertices-search/cli`, run the network-free checks before submitting a change:

```bash
bun install --ignore-scripts
bun run typecheck
bun test
```

<details>
<summary>Repository structure</summary>

```text
vertices-agent-toolkit/
  docs/                       API contract, installation, release policy
  skills/
    vertices-search/          Portable Agent Skill
      agents/                 Agent host metadata
      cli/                    TypeScript CLI, tests and smoke checks
      SKILL.md                Agent instructions
      url-reference.md        CLI and API reference
  portal-overlays/            Portal-specific generation inputs
  scripts/                    Community portal build script
  assets/                     Brand and documentation graphics
  AGENTS.md                   Guidance for coding agents
  CONTRIBUTING.md             Contribution guidelines
```
</details>

## License

The client-side source code is licensed under [MIT](LICENSE). This does not grant unrestricted access to hosted APIs, third-party job content or Vertices trademarks. Hosted access is governed by the [Terms of Use](https://www.verticeshq.com/terms-of-use) and [release policy](docs/release-policy.md).

---

<div align="center">
  <strong>Built for a better job search experience.</strong>

  [Vertices](https://www.verticeshq.com) · [Find jobs](https://www.verticeshq.com/jobs/search) · [Internships](https://www.verticeshq.com/internship-jobs) · [Entry-level jobs](https://www.verticeshq.com/entry-level-jobs) · [Free resume builder](https://www.verticeshq.com/resume)
</div>

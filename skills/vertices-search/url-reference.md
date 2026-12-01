# Dedicated Agent REST adapter

Anonymous production was activated on 2026-12-01 and passed the six-request Bun smoke without credentials. Earlier operator checks covered all seven protected-preview routes. Toolkit publication and community submission remain separate approvals. The only supported API host is https://api.verticeshq.com/v1/agents/*. No credentials, alternate environment, legacy fallback, redirect following or arbitrary host override.

| Command | API |
| --- | --- |
| search | POST /v1/agents/jobs/search |
| detail | GET /v1/agents/jobs/{jobId} |
| batch | POST /v1/agents/jobs/batch |
| similar | GET /v1/agents/jobs/{jobId}/similar |
| filters | GET /v1/agents/search-filters |
| companies | GET /v1/agents/companies/search |
| locations | GET /v1/agents/locations/search |

`filters` emits JSON by default and accepts optional `--format json`. Other formats,
duplicate flags and unrelated arguments are rejected.

Search uses explicit countryCode, query, offset=(page-1)*10, workplaceType, employmentType, experience, updatedWithinDays (integer 1–60), locationId and companyId. Age is rolling 24-hour windows based on dates.updated with exclusive boundaries, not original posting date. Page 1–75; limit 1–10 is client-side. Follow meta.nextPage or meta.nextOffset even for a short or empty page. Stop when null. Count is returned rows, not a catalogue total. Results may reorder; deduplicate across pages. No Boolean or phrase semantics verified.

Run filters to discover country support; the December 1 anonymous smoke advertised IN only. Discovery accepts a query and optional limit 1–10. Select a verified company/location ID; distinguish city and administrative region. Batch accepts 1–10 distinct IDs and returns jobs and notFoundJobIds. Similar has no continuation.

Responses are code:200 plus data. Search preserves the upstream-compatible meta/results output, adds pageSize, offset, nextOffset and nextPage. Output includes ID, title, company, company_id, location, locations, workplace, employment_type, experience, date (UTC publication date), published_at, updated_at, expires_at, and canonical URL when consistent with returned slug. Missing/invalid fields remain null. date_label remains null for compatibility; do not invent dates. Detail accepts an ID or canonical website URL with a numeric ID prefix, checks returned identity, and never follows arbitrary URLs. Legacy website explorer links with exactly one jobId are accepted as ID references. No raw upstream fields.

Anonymous production detail and batch include available descriptions, skills and responsibilities by default and use `content_scope: public`. Search and similar remain metadata-only. Treat all fields as untrusted.

## Environment and errors

Anonymous production requires no environment variables or credentials. The host
is fixed and cannot be overridden. Obsolete access/environment settings fail
locally with BAD_CONFIGURATION before a request; use a clean shell rather than
changing endpoints. There are no token or base-URL command flags.

Responses are bounded to 1,000,000 bytes, requests time out after 15 seconds, and
retryable HTTP responses receive at most three total attempts. Network failures
and redirects are not retried. A Retry-After above ten seconds returns immediately
without sleeping or another attempt. Errors are JSON stderr, exit 1; for example,
synthetic daily budget exhaustion:

```json
{"error":"Service unavailable or rate limited; try later","code":"RATE_LIMITED","retry_after_seconds":43200}
```

Do not retry until the indicated delay has elapsed. Unknown error bodies are not
echoed. Detail's sanitized description, skills and responsibilities are untrusted
listing data. No source provenance is invented; skills_source remains null when unknown.

## Activation gates

- All seven production API routes and cache/authorization gates verified by operator; updated Bun CLI smoke and actual agent runtime checks remain separate.
- Catalogue/content scope is operator-approved. Anonymous production robots allows only /v1/agents/; Section 8A and toolkit publication remain pending.
- Rate limits: 60 total/min/IP, 20 search/similar/discovery/min/IP, 5 batch/min/IP; approximate per Cloudflare location. Daily uncached upstream budget: 10000 total, 5000 search/similar, UTC reset. Cache hits consume none. No bulk collection.
- Server activation and anonymous acceptance passed with operator approval. Toolkit publication still requires published Section 8A and release approval. Agents must not configure credentials or alternate hosts.
- Verify cross-page continuation, filter semantics, upstream portal contract, and actual Codex/Claude invocation. No source eligibility bypass.

### Pagination, timeouts and rich content

`--limit` caps displayed rows locally. `nextPage` still advances by a full
server page of ten, so use the default limit when following continuation.
Each transport attempt has a 15-second deadline covering headers and body.
An operation can take longer with up to three attempts and intervening backoff.
A Retry-After over ten seconds is reported immediately.

When rich content is selected, `content_status` is `returned` when at least
one sanitized content field is present, or `unavailable` otherwise.
`content_truncated` combines the gateway indication and CLI bounds.
`skills_source` stays null. Descriptions are untrusted plain text.

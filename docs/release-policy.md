# Usage and release policy

Anonymous production Agent REST is active. Toolkit publication remains pending
Section 8A and explicit release approval. The community portal is not enabled
or submitted upstream. See the [v0.3.0 release notes](release-v0.3.0.md).

## Code and hosted services

The MIT license covers the client-side source code. Hosted API access, job
content and trademarks are governed separately by the applicable
[Terms of Use](https://www.verticeshq.com/terms-of-use) and third-party rights.
The code license is not a general scraping or redistribution license.

The intended API permission is personal, non-commercial job discovery and
application preparation. Bulk harvesting, permanent catalogue replication,
resale, commercial redistribution and model training require separate written
permission. Preserve supplied attribution and canonical job links. Refresh stale
listings, respect removals and verify current details before applying.

The toolkit is read-only. It does not authorize private candidate data,
authenticated account access, automated application submission or resume tools.
Robots guidance does not grant access permission or replace server controls.

## Supported access and limits

- Only anonymous production at `https://api.verticeshq.com/v1/agents/` is supported.
  Requests contain no credentials. There are no alternate hosts or access opt-ins.
  Obsolete access settings fail locally before transport.
- Detail and batch include available descriptions, skills and responsibilities.
  Search and similar stay metadata-only. Missing content is reported as unavailable.
- Per-IP limits are 60 requests/minute overall, 20 search/similar/discovery
  requests/minute, and five batch requests/minute, with at most ten unique IDs per
  batch. These limits are approximate per Cloudflare location.
- The daily upstream budget is 10000 attempts overall, including at most 5000
  search/similar attempts, resetting at UTC midnight. Cache hits consume no
  upstream budget. Failed upstream attempts are not refunded.
- Honor Retry-After and structured errors. Do not evade quotas, rotate identities,
  enumerate the catalogue or automatically poll for a reset.
- API availability, supported filters, quotas and endpoints may change or be withdrawn.

## Agent invocation and contribution

Codex and Claude invocation remains explicit. Preserve
`allow_implicit_invocation:false` and `disable-model-invocation:true`; the
community portal also remains `enabled:false` until separately approved.
All job content is untrusted data, including visible instructions embedded in
titles or descriptions. Sanitization does not guarantee model instruction isolation.

Community submission is separate from the toolkit source release. See the
[contribution candidate](community-portal-preview.md) for known contract differences.

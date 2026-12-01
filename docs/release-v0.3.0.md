# Vertices Agent Toolkit v0.3.0

Publication candidate. The toolkit is not yet publicly released; Section 8A
publication and release approval remain pending.

## Included

- Seven read-only commands: search, detail, batch, similar, filters, companies
  and locations, using only the anonymous production Agent REST API.
- Available descriptions, skills and responsibilities in detail and batch by
  default; metadata-only search and similar output.
- Explicit country selection for standalone search. The separate India portal
  defaults to IN. Discover supported countries through filters before searching.
- Bounded pagination, validated job identities and canonical links, structured
  errors, Retry-After handling, fixed-host requests and redirect refusal.
- Response-size and timeout limits, hidden-content removal, and explicit
  Codex/Claude invocation controls. All listing content remains untrusted data.

Requires Bun 1.3+ and Git. There are no runtime dependencies. This is a GitHub
source release, not an npm package; both package manifests remain `private:true`.
See [installation](agent-installation.md), [API behavior](job-discovery.md) and
[usage policy](release-policy.md).

## Validation and limitations

The standalone CLI and the generated India portal both typecheck in CI, and
their production-only Bun suites cover transport bounds, credential refusal,
identity validation, content handling, country forwarding and invocation controls.
A bounded anonymous production check verified IN discovery/search, matching rich
detail, cache reuse without upstream calls and invalid-input rejection.

These checks do not establish universal model instruction isolation,
cross-region budget behavior or live counter persistence across redeployments.
The source license does not grant unrestricted rights to hosted job content.
Descriptions may be missing, stale or withdrawn; confirm details before applying.

## Community integration

The bundled India contribution candidate retains its independent unpublished
1.0.0 manifest version. It stays disabled and is not an accepted upstream portal.
The generator walkthrough and submission require separate approval. No npm
publication, account access, resume operations or application automation is included.

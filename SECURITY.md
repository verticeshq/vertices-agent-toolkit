# Security policy

## Supported versions

This toolkit is pre-release. Security fixes are made on `main` and included in the next release. Once versioned releases are published, only the latest release is supported.

## Reporting a vulnerability

Please report vulnerabilities **privately**. Do not open a public issue, pull request or discussion with exploit details.

Use GitHub's private vulnerability reporting: open the **Security** tab of this repository and choose **Report a vulnerability**. If that option is not available, open a public issue that says only that you have a security report and asks for a private channel. Do not include details in it.

A useful report includes the affected file or command, the version or commit, steps to reproduce, and the impact you expect.

## In scope

Issues in the code and instructions in this repository, for example:

- Credentials, tokens or personal data being sent, logged or stored by the CLI
- The CLI contacting a host other than the fixed production API, following redirects or accepting host overrides
- Bypasses of argument validation, job ID or URL validation, or response size and timeout limits
- Job text (titles, company names, descriptions, skills) reaching an agent in a form that can carry hidden or invisible instructions, or causing the agent skill to run commands, change settings or follow links on its own
- Loss of the explicit-invocation controls on the Codex and Claude Code skill metadata
- Unsafe handling of untrusted content, such as shell interpolation of job data

Sanitization of remote content reduces risk but is not a guarantee against prompt injection. Reports of practical bypasses are welcome.

## Out of scope

- The hosted Vertices API, gateway and website. They are not part of this repository. If you find a problem there, report it through the same private channel and we will route it.
- Findings that need a modified or compromised local environment, such as a malicious Bun install or an attacker who can already edit files on your machine.
- Volume-based denial of service against the hosted API, and rate-limit behavior that is documented in [docs/release-policy.md](docs/release-policy.md).
- Missing hardening that has no demonstrated impact.

## Handling

Reports are reviewed by the maintainers. Please give us reasonable time to investigate and fix an issue before disclosing it publicly, and do not access, modify or retain data that is not yours while testing. Never commit credentials, candidate records or private feed payloads, including in reproduction steps.

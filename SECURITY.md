# Security Policy

FlowForge n8n is designed for local-first assurance, but vulnerabilities in parsing, sanitization, generated artifacts, dependencies, or release automation can still put users at risk.

## Supported versions

| Version | Security support |
| --- | --- |
| 0.2.x | Supported |
| 0.1.x and older | Upgrade recommended |

Security fixes are normally made on the current release line. Maintainers may provide guidance for older versions when a backport is practical, but no long-term-support schedule is promised.

## Report a vulnerability

Do not open a public issue, discussion, or pull request for a suspected vulnerability before coordinated disclosure.

Use GitHub's private vulnerability reporting form: [report a vulnerability](https://github.com/mOHAD44DSFASF/flowforge-n8n/security/advisories/new). Include:

- the affected version and environment;
- reproducible steps or a minimal sanitized fixture;
- the expected impact;
- any known mitigations;
- whether the report contains sensitive workflow data.

Never include real credentials, customer payloads, or private n8n exports. If the private reporting form is unavailable, contact the repository owner through GitHub and ask for a private reporting channel without disclosing exploit details.

Maintainers will acknowledge and triage reports on a best-effort basis, coordinate remediation and disclosure with the reporter, and credit reporters who want attribution. Response and fix times depend on severity and maintainer availability; this project does not promise a fixed service-level agreement.

## Scope

Reports about credential redaction bypasses, unsafe generated files, denial of service from untrusted workflow JSON, dependency compromise, or release-pipeline integrity are in scope. Vulnerabilities in n8n itself or third-party services should be reported to their respective maintainers unless FlowForge introduces the exposure.

---
changelogVersion: 1
plugin: translation
version: "0.2.1"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [0.2.1]

### Added

- Resolve project/location parents on the server from the host's service-account project and fixed us-central1 location.
- Accept relative model, glossary and dataset names without changing opaque text or labels.

### Fixed

- Route project-level translation aliases through the fixed regional endpoint.

### Security

- Reject cross-project and cross-location resources on submission, usage evaluation and polling, including trusted Operations in a different location.
- Preserve host-owned task references and fail closed when service-account project metadata is missing.
- Use OWASP ASVS 5.0.0 as the security reference and apply Authorization Cheat Sheet controls for server-side permission checks on every request and deny-by-default behavior; authentication/session transport remains host-owned. This is not a full ASVS compliance claim.

### Migration

- Update Translation to 0.2.1 on the already-upgraded host; no further new-api code changes are required. Stop sending project/location parents and prefer relative resource names.
- Remove project/resourceProjects channel overrides. Existing full names must match the service-account project and us-central1.
- Billing expressions, reservations and failure-usage capabilities are unchanged. Live Google/IAM/billing validation remains necessary before production use.

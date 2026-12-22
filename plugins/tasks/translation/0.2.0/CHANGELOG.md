---
changelogVersion: 1
plugin: translation
version: "0.2.0"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [0.2.0]

### Added

- Opt into frozen measured failure settlement without changing failed or cancelled task status.
- Show localized character, page and training-hour units without changing quantities or prices.
- Require explicit upgraded-host capabilities; preserve version 0.1.0 for older hosts.

### Fixed

- Accept official EU/US multi-regional HTTPS origins.
- Freeze numeric project names from a verified submission to that exact task without exposing arbitrary project aliases during polling.
- Reject all-empty text before sending instead of omitting Google's minimum character charge.
- Format Migration as the list required by the marketplace parser.

### Security

- Reject snake_case protocol aliases and conflicts that bypass Storage and project restrictions while preserving opaque text and map keys.
- Use gateway task IDs for Operation get/wait/cancel/delete, check ownership and pin the original channel; disable project-wide list and external Operation management.

### Migration

- Upgrade new-api before installing 0.2.0. Paid asynchronous operations, resource changes and cancellation remain disabled by default. Live Google validation and complete metering are still required before production use.

- Replace params.name with top-level originTaskId on Operation calls and use the original job's API version; project-wide Operation list is not exposed.
- Do not enable deletion in production until billing evidence is retained before deleting an Operation.

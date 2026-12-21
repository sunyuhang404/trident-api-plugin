---
changelogVersion: 1
plugin: translation
version: "0.1.0"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [0.1.0]

### Added

- Call the complete v3, v3beta1 and v2 Translation method catalogue through `/translation/v1/invoke` on a Translation plugin channel.
- Authenticate using Google Cloud service-account JSON and the host's existing OAuth implementation.
- Retrieve synchronous results immediately and poll asynchronous Google Operations with gateway-owned task IDs.
- Report Unicode input/output quantities and upstream single-family batch billable quantities; preserve reservations when actual evidence is unavailable.
- Inspect the API catalogue at `/translation/v1/methods`, with explicit native-REST and host settlement limitations.

### Security

- Restrict credentialed requests to official Google HTTPS origins, configured projects and Cloud Storage prefixes.
- Keep resource changes, paid asynchronous jobs and Operation cancellation disabled until administrators explicitly enable them on suitable channels.

### Migration

- Configure plugin-specific `google-translation` prices and document/batch/training reservations before enabling those methods.
- Upgrade the host's native resource routing, partial-charge terminal settlement and usage evidence before claiming complete production integration.

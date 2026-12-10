---
changelogVersion: 1
plugin: tripo
version: "1.0.15"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.15]

### Added

- Added support for Tripo H3.5 (`v3.5-20261108`) across text-to-model, image-to-model, and multiview-to-model with its own pricing profile (`MODEL_GENERATION_H35_SCHEMA`) and `upscale` boolean validation.

### Fixed

- Fast texture requests now accept an omitted `texture_version` or the compatible `v3.0-20250812` alias, preserving upstream defaults and standard-texture billing.

## [1.0.4]

### Changed

- Each request reports the selected price tier, and the console sets every price.

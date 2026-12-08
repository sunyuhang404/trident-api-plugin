---
changelogVersion: 1
plugin: happywan
version: "1.0.1"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.1]

### Added

- Pricing rows include a video input unit price. Requests with a reference video reserve its seconds and settle `input_video_duration`.

## [1.0.0]

### Added

- HappyWan task plugin for Alibaba Model Studio video generation.
- Models `happywan` and `happywan-prime`.
- Native create and query routes, also served under `/happywan`, plus `openai_video`.
- Pricing rows for every task type and resolution. Prices are configured in the console.

### Fixed

- OpenAI Video accepts a channel model alias and sends the mapped HappyWan model.
- OpenAI `size` values that match the HappyWan pixel table become a resolution and ratio.
- Reference images or audio without a task type bill as reference-to-video. A reference video still needs an explicit task type.
- OpenAI Video retrieve includes the upstream or host failure reason.

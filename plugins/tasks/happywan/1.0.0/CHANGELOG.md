---
changelogVersion: 1
plugin: happywan
version: "1.0.2"
locale: en
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.0.2]

### Added

- Support every documented HappyWan parameter on native and OpenAI Video JSON/multipart requests, including dynamic range and explicit boolean values.
- HappyWan Prime 4K output, HDR, UHD/DCI ratios, all published 4K pixel sizes, and a separate 4K pricing tier. The standard model keeps its supported resolution tiers.
- Automatic reference-video requests retain the vendor's task selection and use an automatic video task pricing row, reserving up to 45 seconds each of input and output.

### Fixed

- Enforce the model-specific 4K/HDR, output-format, image-to-video, and video-extension constraints before submission, including channel model mappings.
- Truncate prompts at 25,000 Unicode characters as specified by the API.
- Recognize SR 2160 as 4K on completion and exclude input video duration from output settlement when only total duration is reported.

### Migration

- Update the installed plugin to 1.0.2; existing installations do not reload a changed marketplace script automatically.
- Configure the new Prime 4K and automatic video task pricing rows before enabling those requests. Set automatic rows to cover the possible reference/edit/extend rates because the API chooses the task type and does not report it in usage. Existing configured prices are not rewritten.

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

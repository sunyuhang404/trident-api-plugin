---
changelogVersion: 1
plugin: qianfan_kling
version: "1.0.0"
locale: en
---
# Changelog

## [1.0.0]

### Added

- Standalone Task Plugin API v1 plugin for the Kling-compatible API through Baidu Qianfan.
- Models: `kling-3.0`, `kling-3.0-turbo`, `kling-3.0-omni`, `kling-4.0`, `kling-4.0-flash`, and `kling-4.5-preview`.
- Model-specific text-to-video, image-to-video, and omni-video operations, with task polling and video artifacts.
- Native submit routes: `POST /qianfan_kling/text-to-video/:model`, `POST /qianfan_kling/image-to-video/:model`, and `POST /qianfan_kling/omni-video/:model`. Query with `GET /qianfan_kling/tasks?task_ids=<gateway-task-id>`.
- OpenAI Video JSON/multipart requests and OpenAI Responses synchronous, streaming, and background requests.
- Credit-based usage estimates and settlement from upstream resource-package deductions or CNY list-price billing. Explicit zero deductions are preserved; invalid deductions retain the reservation.
- Model-specific duration, resolution, audio, and HDR checks on the effective outbound request. Prompt-controlled durations and unknown reference-video durations reserve the model maximum.
- CDN artifact downloads do not carry the Baidu API key. Native replies expose gateway task IDs.

### Configuration

- Install `plugin.js` as a third-party task plugin and bind it to a plugin channel. This is not a replacement for the built-in Kling channel.
- Default base URL: `https://vod.gz.baidubce.com/async/kling`. Use the complete Baidu API key without a `Bearer` prefix and enable only models available to your Qianfan account.
- Configure the Kling credit unit price in the console before serving requests. The plugin returns quantities, not a selling price, and does not rewrite administrator pricing.

### Scope

- This version does not implement image generation, motion control, material management, or draft-to-video.
- Local regression and host-runtime checks do not confirm live model access, account entitlements, or successful paid upstream generation.

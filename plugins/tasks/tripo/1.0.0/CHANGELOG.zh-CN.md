---
changelogVersion: 1
plugin: tripo
version: "1.0.15"
locale: zh-CN
---
# Changelog

## [1.0.15]

### Added

- 新增支持 Tripo H3.5 模型（`v3.5-20261108`），涵盖文生三维、图生三维与多视图生三维，并配置专属计费字段与 `upscale` 布尔参数校验。

### Fixed

- 修复快速纹理请求被误拦的问题：允许省略 `texture_version` 或使用兼容别名 `v3.0-20250812`，保留上游默认行为并按标准贴图计费。

## [1.0.4]

### Changed

- 每次请求只上报所选价档，各项价格在控制台配置。

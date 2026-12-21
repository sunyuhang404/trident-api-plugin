---
changelogVersion: 1
plugin: translation
version: "0.1.0"
locale: zh-CN
---
# Changelog

## [0.1.0]

### Added

- 在 Translation 插件渠道通过 `/translation/v1/invoke` 调用完整的 v3、v3beta1 和 v2 Translation 方法目录。
- 使用 Google Cloud 服务账号 JSON，复用宿主现有 OAuth 鉴权。
- 即时返回同步结果，并通过宿主任务 ID 查询和轮询异步 Google Operation。
- 返回 Unicode 输入输出数量及单模型类别批量任务的上游计费用量；缺少实际证据时保留预扣数量。
- 通过 `/translation/v1/methods` 查看接口目录，并明确原生 REST 与宿主结算限制。

### Security

- 携带凭证的请求仅允许访问官方 Google HTTPS 地址、配置的项目和 Cloud Storage 前缀。
- 资源变更、付费异步作业和 Operation 取消默认关闭，由管理员在适当渠道明确开启。

### Migration

- 启用相关方法前，配置 `google-translation` 的插件专属价格及文档、批量和训练预留数量。
- 完成宿主原生资源路由、终态部分扣费结算及可信用量升级后，才能声明完整的生产接入能力。

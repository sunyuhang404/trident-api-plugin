---
changelogVersion: 1
plugin: translation
version: "0.2.1"
locale: zh-CN
---
# Changelog

## [0.2.1]

### Added

- 服务端从宿主服务账号项目与固定 us-central1 区域补齐资源 parent
- 支持模型、术语表和数据集相对资源名，保留原始文本和 labels

### Fixed

- 项目级翻译别名转发到固定区域端点

### Security

- 提交、用量计算和轮询均拒绝跨项目/区域资源，已有 Operation 也不能绕过区域限制
- 保留宿主任务归属校验；缺少服务账号项目元数据时拒绝请求
- 以 OWASP ASVS 5.0.0 为安全参考，按 Authorization Cheat Sheet 执行服务端逐请求检查与默认拒绝；认证和会话传输仍由宿主管理，不声明完整 ASVS 合规

### Migration

- 在已经升级的宿主上更新 Translation 至 0.2.1，无需再改 new-api。普通调用不再传项目/区域 parent，资源建议使用相对名称
- 移除渠道 project/resourceProjects 覆盖配置；已有完整资源名必须匹配服务账号项目和 us-central1
- 价格表达式、预留数量和失败计量能力不变，生产使用前仍需真实 Google、IAM 和账单核验

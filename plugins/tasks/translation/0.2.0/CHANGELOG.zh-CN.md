---
changelogVersion: 1
plugin: translation
version: "0.2.0"
locale: zh-CN
---
# Changelog

## [0.2.0]

### Added

- 启用提交时冻结的失败实测用量结算，失败或取消状态保持不变
- 显示本地化字符、页及训练小时单位，不改变数量或价格
- 明确要求升级宿主能力，并保留适配旧宿主的 0.1.0 版本

### Fixed

- 接受正式 EU/US 多区域 HTTPS 地址
- 将上游返回的数字项目编号冻结到已校验提交的同一任务，轮询不开放任意项目别名
- 全空文本在发送前被拒绝，避免漏计 Google 的最低字符费用
- 修正 Migration 为符合市场解析契约的列表

### Security

- 拒绝协议字段的 snake_case 别名及冲突，防止绕过 Storage 和项目白名单，保留不透明文本和映射键
- Operation get/wait/cancel/delete 使用宿主任务 ID，校验归属并固定原渠道；禁用项目级 list 和外部 Operation 管理

### Migration

- 先升级 new-api，再安装 0.2.0。付费异步、资源变更和取消仍默认关闭；生产启用前仍需真实 Google 验证和完整计量核验。

- Operation 调用改传顶层 originTaskId，不再传 params.name；使用与原作业一致的 API 版本，项目级 Operation list 不再开放
- 删除前计费证据保留尚未完成，生产环境不要启用删除

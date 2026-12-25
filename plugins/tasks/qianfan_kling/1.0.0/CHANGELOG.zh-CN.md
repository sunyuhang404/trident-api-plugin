---
changelogVersion: 1
plugin: qianfan_kling
version: "1.0.0"
locale: zh-CN
---
# Changelog

## [1.0.0]

### Added

- 独立 Task Plugin API v1 插件，通过百度千帆接入可灵兼容接口。
- 模型：`kling-3.0`、`kling-3.0-turbo`、`kling-3.0-omni`、`kling-4.0`、`kling-4.0-flash` 和 `kling-4.5-preview`。
- 按模型支持文生视频、图生视频与全能视频操作，提供任务轮询和视频产物。
- 原生提交接口：`POST /qianfan_kling/text-to-video/:model`、`POST /qianfan_kling/image-to-video/:model`、`POST /qianfan_kling/omni-video/:model`。查询接口：`GET /qianfan_kling/tasks?task_ids=<网关任务ID>`。
- 支持 OpenAI Video JSON/multipart，以及 OpenAI Responses 同步、流式和后台请求。
- 按资源包单位估算用量，完成后按上游资源包扣除量或人民币原价结算；保留明确的零扣费，异常扣费数据保留预扣用量。
- 对最终上游请求执行模型对应的时长、分辨率、音频与 HDR 校验；提示词决定的时长及未知参考视频时长按模型上限预扣。
- CDN 产物下载不携带百度 API Key；原生响应使用网关任务 ID。

### Configuration

- 将 `plugin.js` 安装为第三方任务插件并绑定插件渠道，不替换内置可灵渠道。
- 默认地址：`https://vod.gz.baidubce.com/async/kling`。填写完整百度 API Key，不加 `Bearer` 前缀；只启用千帆账号已开放的模型。
- 提供服务前在控制台配置可灵资源包单位单价。插件返回用量而非销售价格，不改写管理员定价。

### Scope

- 本版本不实现图片生成、动作控制、素材管理及草稿生视频。
- 本地回归和宿主运行时检查不代表已验证真实模型权限、账号开通情况或付费上游生成。

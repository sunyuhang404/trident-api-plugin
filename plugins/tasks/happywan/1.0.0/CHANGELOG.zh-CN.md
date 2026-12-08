---
changelogVersion: 1
plugin: happywan
version: "1.0.1"
locale: zh-CN
---
# Changelog

## [1.0.1]

### Added

- 定价行增加视频输入单价。带参考视频的请求按秒预扣，完成后按 `input_video_duration` 结算。

## [1.0.0]

### Added

- HappyWan 任务插件，对接阿里云百炼视频生成。
- 模型 `happywan` 与 `happywan-prime`。
- 原生创建与查询路径，同时挂在 `/happywan` 下，并支持 `openai_video`。
- 按任务类型和分辨率列出全部价格行。价格在控制台配置。

### Fixed

- OpenAI Video 接受渠道模型别名，上游仍发送映射后的 HappyWan 模型。
- 与 HappyWan 像素表一致的 OpenAI `size` 会转成分辨率和宽高比。
- 只有参考图片或音频、且未指定任务类型时，按参考生视频计费。参考视频仍须显式指定任务类型。
- OpenAI Video 查询在失败时返回上游或网关的失败原因。

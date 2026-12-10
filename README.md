# trident-api-plugin

new-api 任务插件市场源。当前包含：

- **Tripo**：三维生成
- **BytePlus ModelArk**：火山海外版（Dreamina Seedance 视频、Seedream / Dola 图片）
- **HappyWan**：阿里云百炼 HappyWan 视频生成
- **Seed3D**：火山方舟 Seed3D 3.0 图生三维

管理后台把本仓库的 `index.json` 配成市场源后，浏览器会按索引去拉对应的 `plugin.js`。

## 目录

- `plugins/tasks/tripo/1.0.0/plugin.js`：Tripo 插件
- `plugins/tasks/byteplus/1.0.0/plugin.js`：BytePlus ModelArk 插件
- `plugins/tasks/happywan/1.0.0/plugin.js`：HappyWan 插件
- `plugins/tasks/seed3d/1.0.0/plugin.js`：Seed3D 插件
- `index.json`：市场索引
- `AGENTS.md`：插件开发规范。改插件前先读，其中包含换行与索引 SHA-256
- `tests/`：插件自检

## Tripo

上游 Base URL：`https://openapi.tripo3d.com/v3`。

安装并绑定渠道后，客户端调用网关，路径比上游多一个 `/tripo` 前缀：

- `POST /tripo/v3/generation/text-to-model`
- `POST /tripo/v3/generation/image-to-model`
- `POST /tripo/v3/generation/multiview-to-model`
- `POST /tripo/v3/generation/image-to-splat`
- `GET /tripo/v3/tasks/:task_id`

文本、图片和多视图生成 3D 共用六个官方渠道模型：`v3.5-20261108`、`v3.1-20260211`、`v3.0-20250812`、`v2.5-20250123`、`P1-20260311`、`P2-20260801`。

## BytePlus ModelArk（火山海外版）

上游 Base URL：`https://ark.ap-southeast.bytepluses.com`。

这是类型 61「任务插件」渠道，不占用国内豆包的渠道类型 45 / 54。控制台安装 `byteplus` 后：

1. 新建渠道，类型选 **Task Plugin**
2. 绑定插件 `byteplus`
3. Base URL 可留空（会带上默认海外地址），Key 填 BytePlus API Key
4. 模型列表勾选需要的海外模型名，再到「模型定价」里按可视化表填美元价

网关原生路径（也会挂在 `/byteplus` 下）：

- `POST /api/v3/contents/generations/tasks`
- `GET /api/v3/contents/generations/tasks/:task_id`
- `POST /api/v3/images/generations`

并支持宿主协议 `openai_video` / `openai_image` / `openai_responses`。

### 视频模型（Seedance 2.0 / 2.5）

| 模型 | 分辨率 | 最长时长 | 参考视频 |
| --- | --- | --- | --- |
| `dreamina-seedance-2-5-flash-261115` | 480p / 720p | 30s | 是 |
| `dreamina-seedance-2-5-260628` | 480p / 720p / 1080p / 4k | 30s | 是 |
| `dreamina-seedance-2-0-260128` | 480p / 720p / 1080p / 4k | 15s | 是 |
| `dreamina-seedance-2-0-fast-260128` | 480p / 720p | 15s | 是 |
| `dreamina-seedance-2-0-mini-260615` | 480p / 720p | 15s | 是 |

定价按上游计费 token（美元 / 百万 token），可视化编辑器会按分辨率 × 是否有参考视频拆行。刊例以 [BytePlus ModelArk Pricing](https://docs.byteplus.com/en/docs/modelark/model-pricing) 为准。不包含 Seedance 1.0。

### 图片模型（Seedream / Dola 5.0 / 5.5）

| 模型 | 说明 |
| --- | --- |
| `dola-seedream-5-5-261028` | 交互编辑 + 图层拆分 |
| `dola-seedream-5-0-pro-260628` | 交互编辑 + 图层拆分 |
| `dola-seedream-5-0-flash-260915` | 交互编辑 + 图层拆分 |
| `dola-seedream-5-0-lite-260128` | 单图 / 组图，可联网搜索 |

不包含 Seedream 4.x。

### 聊天模型（Seed，不在本插件）

Seed 走 Chat / Responses，不是视频图片任务插件。海外用火山方舟渠道（类型 45），Base URL 填 `https://ark.ap-southeast.bytepluses.com`：

| 模型 |
| --- |
| `dola-seed-2-1-turbo-260628` |
| `seed-2-0-pro-260328` |
| `seed-2-0-lite-260428` |
| `seed-2-0-mini-260428` |
| `seed-2-0-code-preview-260328` |

插件不内置价格。价格保存在网关模型定价里。变更记录见 `plugins/tasks/byteplus/1.0.0/CHANGELOG.md`。

## HappyWan（阿里云百炼）

这是类型 61「任务插件」渠道，不占用百炼渠道类型 17。控制台安装 `happywan` 后：

1. 新建渠道，类型选 **Task Plugin**
2. 绑定插件 `happywan`
3. Base URL 填工作空间地址，例如 `https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com`。模型、接入点和 API Key 必须在同一地域。北京、新加坡、日本、法兰克福、美东、香港的域名见官方文档
4. Key 填百炼 API Key
5. 模型列表勾选 `happywan`（标准版）和 `happywan-prime`（优速版）
6. 到「模型定价」里按任务类型 × 分辨率填写视频生成单价。插件不写价格

官方路径（也会挂在 `/happywan` 下）：

- `POST /api/v1/services/aigc/video-generation/video-synthesis`
- `GET /api/v1/tasks/:task_id`

也支持 `openai_video`。文生、首帧、尾帧、首尾帧可以直接用提示词和图片 URL。参考生视频、视频编辑、视频延长走官方请求体，或在 `metadata.media` 里放同样的素材。

定价页一共 21 行：7 种任务 × 3 档分辨率（480P / 720P / 1080P）。每行有视频生成单价和视频输入单价，单位都是秒。未指定时长或时长为 `-1` 时，生成按 45 秒预扣，完成后按 `output_video_duration` 结算。请求里有参考视频时，输入按 45 秒预扣，完成后按 `input_video_duration` 结算。音频开关不单独计价。价格以控制台填写的为准。

变更记录见 `plugins/tasks/happywan/1.0.0/CHANGELOG.md`。

## Seed3D 3.0（火山方舟）

这是类型 61「任务插件」渠道，不占用国内豆包的渠道类型 45 / 54。控制台安装 `seed3d` 后：

1. 新建渠道，类型选 **Task Plugin**
2. 绑定插件 `seed3d`
3. Base URL 可留空（默认 `https://ark.cn-beijing.volces.com`），Key 填方舟 API Key
4. 模型列表勾选 `doubao-seed3d-3-0-261128`。接入点 ID 通过渠道模型映射发到上游
5. 到「模型定价」里分别填写几何生成单价和纹理生成单价，单位是美元/百万 token。官方刊例是 0.08 元/千 token，即 80 元/百万 token。插件不写汇率

官方路径（也会挂在 `/seed3d` 下）：

- `POST /api/v3/contents/generations/tasks`
- `GET /api/v3/contents/generations/tasks/:task_id`

三种任务：图生白模、图生带纹理、白模贴纹理。预扣按档位固定 token，成功后改用查询响应里的 `geometry_tokens` 和 `texture_tokens` 结算。列表、取消和删除不由插件代理。字段说明见 `docs/seed3d-3.0.md`。

## 自检

```bash
node --test tests/tripo-text-to-model.test.mjs
node --test tests/byteplus-models.test.mjs
node --test tests/happywan-video.test.mjs
node --test tests/seed3d.test.mjs
```

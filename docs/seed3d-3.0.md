# Seed3D 3.0 接入说明

火山方舟 Seed3D 3.0 的创建、查询、列表、取消或删除、计费，以及在 new-api 任务插件里的落点。字段以接入文档截图为准。飞书原文未打开。

- Base URL：`https://ark.cn-beijing.volces.com`
- 鉴权：`Authorization: Bearer <API Key>`
- Model ID：`doubao-seed3d-3-0-261128`。创建时也可以传 `ep-` 开头的接入点 ID
- 异步：创建只返回任务 ID。用查询看状态，成功后从 `content.file_url` 下载 zip

| 接口 | 方法 | 路径 |
| --- | --- | --- |
| 创建 | POST | `/api/v3/contents/generations/tasks` |
| 查询 | GET | `/api/v3/contents/generations/tasks/{id}` |
| 列表 | GET | `/api/v3/contents/generations/tasks` |
| 取消或删除 | DELETE | `/api/v3/contents/generations/tasks/{id}` |

任务 ID 从 `created_at` 起 7 天有效。查询和列表的上游窗口都是 `[T-7 天, T)`，`T` 是发起请求时的 UTC Unix 秒。

## 网关插件落点

独立插件 `seed3d`，不并进豆包插件。两边共用创建和查询这两条路径；`doubao-seed3d-3-0-261128` 不属于豆包声明的模型，由 `seed3d` 接住。

渠道用类型 61（Task Plugin），绑定 `seed3d`。Base URL 用上面的北京域名，Key 填方舟 API Key。和 Seedance 共用一把 Key 也要单独一条渠道。接入点 ID 通过渠道模型映射发到上游，客户端创建体里的 `model` 仍可写 `doubao-seed3d-3-0-261128`。

插件只注册：

- `POST /api/v3/contents/generations/tasks`
- `GET /api/v3/contents/generations/tasks/:task_id`

`callback_url` 不转发，网关自己轮询。列表不注册：它列出的是该接入点上、这把 Key 能看见的上游任务，ID 是方舟任务 ID，包含不是经本网关提交的任务。取消和删除也不注册，原因见文末。

建议文件：

- `plugins/tasks/seed3d/plugin.js`，或按本仓库版本目录存放
- 测试覆盖三种合法创建、参数串任务被拒绝、查询状态、zip 产物、各档位预扣和响应结算

`fetchMode` 用 `per_task`。`upstreams` 包含 `vendor` 和 `new_api`，另一个网关可以用 `/seed3d` 前缀转发。

## 创建任务

`POST /api/v3/contents/generations/tasks`

提交图片或白模，创建一个异步任务。受理后只返回 `id`。进度和产物通过查询获取。

任务类型由 `content` 的组合、`role` 和 `texture` 决定。

| 任务 | 输入 | 参数 |
| --- | --- | --- |
| 图生白模 | 1–6 张不同视角图，必须有 `front_view` | `texture: false`，必填 `geometry_quality` |
| 图生带纹理 | 同样 1–6 张视角图，必须有 `front_view` | `texture: true`（默认），必填 `geometry_quality` |
| 白模贴纹理 | 1–6 张视角图，必须有 `front_view`，另加 1 个 `role: mesh_to_texture` 的白模 | 不能传 `texture`、`geometry_quality`、`geometry_detail`、`face` |

`content` 在文档里标为可选。三种任务实际上都要图，空 `content` 应拒绝。输入项不必由客户端排固定顺序。

### model

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `model` | string | 是 | 模型 ID 或接入点 ID。模型 ID 为 `doubao-seed3d-3-0-261128` |

### content 图片

用于三种任务。`type` 固定 `image_url`，`role` 指定视角。

| 字段 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `content[].type` | string | 是 | — | 固定 `image_url` |
| `content[].image_url` | object | `type` 为 `image_url` 时必填 | — | 图片对象 |
| `content[].image_url.url` | string | 同上 | — | 公网 URL，或 `data:image/<小写格式>;base64,<payload>` |
| `content[].role` | string | 否 | `front_view` | 视角 |

单张图片要求：

- 格式：jpeg、png、webp、bmp、tiff、gif。多帧 gif 只处理第一帧
- 宽高比（宽/高）：`[0.4, 2.5]`
- 宽高（px）：`[300, 6000]`
- 单张小于 30 MB。请求体不超过 64 MB。大文件不用 Base64

视角以主参考图 `front_view` 的观察位置为基准。它不是物体物理意义上的正面，而是最希望被还原的那一面。

| role | 含义 |
| --- | --- |
| `front_view` | 主参考图。必填 |
| `back_view` | 物体不动，观察者相对主参考位置绕物体 180° 后看到的视图 |
| `left_view` | 物体不动，观察者从主参考位置向左绕物体 90° |
| `right_view` | 物体不动，观察者从主参考位置向右绕物体 90° |
| `top_view` | 从物体正上方向下看 |
| `bottom_view` | 从物体正下方向上看 |

约束：

- 每个视角只支持 1 张图，必须分条传入。不要把多视角拼进同一张图
- 省略 `role` 时默认为 `front_view`
- 两张及以上相同 `role` 报错。多张都省略 `role` 时都会被当成 `front_view` 并报错

图生白模示例：

```json
{
  "model": "doubao-seed3d-3-0-261128",
  "content": [
    {
      "type": "image_url",
      "image_url": { "url": "<FRONT_IMAGE_URL>" },
      "role": "front_view"
    }
  ],
  "texture": false,
  "geometry_quality": "medium"
}
```

图生带纹理示例：

```json
{
  "model": "doubao-seed3d-3-0-261128",
  "content": [
    {
      "type": "image_url",
      "image_url": { "url": "<FRONT_IMAGE_URL>" },
      "role": "front_view"
    }
  ],
  "texture": true,
  "geometry_quality": "medium"
}
```

插件不下载图片，因此不检查像素、宽高比和 30 MB。这些留给上游。role、张数和「必须有且只有一张正面」在解码阶段拒绝。

### content 白模文件

只用于白模贴纹理。`type` 固定 `file_url`，`role` 固定 `mesh_to_texture`。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `content[].type` | string | 是 | 固定 `file_url` |
| `content[].file_url` | object | `type` 为 `file_url` 时必填 | 白模对象 |
| `content[].file_url.url` | string | 同上 | 公网模型文件 URL。不支持 Base64 |
| `content[].role` | string | 同上 | 固定 `mesh_to_texture` |

文件要求：

- 格式 glb
- 小于 200 MB
- 面数建议 `[300, 2000000]`，上限 `3500000`
- 包内 mesh 文件不超过 30 个
- 白模自带的纹理会被忽略

```json
{
  "model": "doubao-seed3d-3-0-261128",
  "content": [
    {
      "type": "file_url",
      "file_url": { "url": "<MESH_GLB_URL>" },
      "role": "mesh_to_texture"
    },
    {
      "type": "image_url",
      "image_url": { "url": "<FRONT_IMAGE_URL>" },
      "role": "front_view"
    }
  ]
}
```

插件只检查类型、role 和 URL 形态（拒绝 data URI）。体积、面数和 mesh 个数不下载检查。

### 顶层参数

与 `model`、`content` 同级。

| 参数 | 类型 | 必填 | 默认 | 适用任务 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `texture` | boolean | 否 | `true` | 图生白模、图生带纹理 | `true` 生成带纹理模型，`false` 生成白模。白模贴纹理传入即错 |
| `geometry_quality` | string | 图生两种任务必填 | — | 同上 | `low`、`medium`、`high`、`xhigh`、`ultra`。白模贴纹理传入即错 |
| `geometry_detail` | string | 否 | `micro` | 仅 `high`、`xhigh`、`ultra` | `smooth` 表面更平；`micro` 保留高频细节。其他档位传入即错 |
| `face` | integer | 否 | 见下表 | 图生两种任务 | 目标面数，替代 `subdivision_level`。必须落在档位允许区间内，否则报错。白模贴纹理传入即错 |
| `texture_resolution` | string | 否 | `4k` | 图生带纹理、白模贴纹理 | `4k` 或 `8k`。图生白模传入即错 |
| `preserve_uv` | boolean | 否 | `false` | 仅白模贴纹理 | `true` 沿用白模已有 UV；`false` 重新生成。白模没有有效 UV 时，即使传 `true` 也会重新生成。其他任务传入即错 |
| `file_format` | string | 否 | `glb` | 按任务 | 压缩包内的模型格式。与任务类型不匹配时报错。产物始终是 zip |
| `callback_url` | string | 否 | — | 全部 | 状态变化时方舟向该地址 POST，体与查询响应一致。网关不转发 |
| `execution_expires_after` | integer | 否 | `172800` | 全部 | 从 `created_at` 起算的超时秒数，范围 `[3600, 259200]` |
| `priority` | integer | 否 | `0` | 全部 | `[0, 9]`，越大越优先。只影响同一接入点内的排队，不打断 `running`，不影响其他接入点。相同优先级之间仍按 FIFO |
| `service_tier` | string | 否 | `default` | 全部 | 目前只有 `default`。提交后不能改 |
| `safety_identifier` | string | 否 | — | 全部 | 终端用户标识。英文数字，单个用户唯一，最长 64。建议传哈希，避免明文隐私 |

`geometry_quality` 含义：

| 档位 | 用途 |
| --- | --- |
| `low` | 优先生成效率。白模参考、游戏展示、非核心道具 |
| `medium` | 兼顾细节和表面规整。广告、产品原型、XR |
| `high` | 复杂结构和局部细节。3A 核心角色、影视原型、品牌展示 |
| `xhigh` | 更强的复杂结构和细部。3D 打印、数字雕塑、收藏品、影视特效 |
| `ultra` | 更高局部密度。特写服装、建筑细部、薄件和小装饰 |

`high`、`xhigh`、`ultra` 才可以再传 `geometry_detail`。

`face` 允许区间、默认值和文档推荐区间：

| `geometry_quality` | 允许区间 | 默认 | 推荐 |
| --- | --- | --- | --- |
| `low` | 100000–500000 | 300000 | 10 万–50 万 |
| `medium` | 300000–1000000 | 500000 | 30 万–100 万 |
| `high` | 300000–2000000 | 1500000 | 100 万–200 万 |
| `xhigh` | 1500000–2500000 | 2000000 | 文档未给推荐区间 |
| `ultra` | 2000000–3500000 | 2500000 | 文档未给推荐区间 |

插件按允许区间拒绝，不把推荐区间当成硬限制。面数越高，几何越细，文件越大。实际输出面数会在目标附近浮动。Seed3D 3.0 不再接受 `subdivision_level`。

`file_format`：

| 任务 | 允许值 |
| --- | --- |
| 图生白模 | `glb`、`usdz`、`usd`、`fbx`、`obj`、`3mf`、`stl` |
| 图生带纹理、白模贴纹理 | `glb`、`usdz`、`usd`、`fbx`、`obj`、`3mf` |

`callback_url` 会在 `queued`、`running`、`succeeded`、`failed`、`expired` 时回调。`succeeded` 和 `failed` 若 5 秒内没收到成功响应，会重试，最多三次。`expired` 表示任务在排队或运行中超过 `execution_expires_after`。网关插件拒绝该字段，改为自己轮询。正在运行的任务不能取消，只能等到结束或等到这个超时。

### 创建响应

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 任务 ID。从 `created_at` 起 7 天后失效 |

## 查询任务

`GET /api/v3/contents/generations/tasks/{id}`

路径参数 `id` 必填。成功后从 `content.file_url` 下载 zip。只支持最近 7 天。

### 响应

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 任务 ID |
| `model` | string | 实际使用的模型名称和版本 |
| `status` | string | 见下表 |
| `created_at` | integer | 创建时间，Unix 秒 |
| `updated_at` | integer | 最后更新时间，Unix 秒 |
| `service_tier` | string | 实际服务等级 |
| `execution_expires_after` | integer | 提交时的过期秒数。超时未完成会标为 `expired` |
| `priority` | integer | 与创建时一致 |
| `safety_identifier` | string | 创建时传了才回显 |
| `content` | object | 输出 |
| `content.file_url` | string | 3D zip 的 URL |
| `geometry_quality` | string | 实际几何档位。只在图生白模、图生带纹理时返回 |
| `texture_resolution` | string | 实际纹理分辨率，`4k` 或 `8k`。只在图生带纹理、白模贴纹理成功时返回 |
| `file_format` | string | 压缩包内的模型格式 |
| `usage` | object | 分项计量，见计费 |
| `error` | object | 失败时的错误。成功时为 null |
| `error.code` | string | 错误码 |
| `error.message` | string | 错误说明 |

| status | 含义 |
| --- | --- |
| `queued` | 排队中 |
| `running` | 运行中 |
| `cancelled` | 已取消。只由排队中的任务取消而来，24 小时后自动删除 |
| `succeeded` | 成功 |
| `failed` | 失败 |
| `expired` | 超时 |

`content.file_url`：

- 有效期 24 小时，下载次数上限 100
- 内容是 zip，包内格式等于创建时的 `file_format`
- 过期后不会重新签发。文档建议用 TOS 数据订阅做长期保存

网关映射：`queued` 排队，`running` 进行中，`succeeded` 成功，`failed`、`cancelled`、`expired` 失败。失败原因用 `error.message`。原生查询保持方舟 JSON，只把 `id` 换成网关任务 ID。

产物用一条 `type: "file"`、`mimeType: application/zip` 的记录暴露。下载不带渠道密钥。每次经网关拉取都计入那 100 次。

用量字段：

| 字段 | 说明 |
| --- | --- |
| `usage.completion_tokens` | `geometry_tokens + texture_tokens` |
| `usage.completion_tokens_details.geometry_tokens` | 几何计量。白模贴纹理为 0 |
| `usage.completion_tokens_details.texture_tokens` | 纹理计量。图生白模为 0 |
| `usage.total_tokens` | 等于 `completion_tokens`。不统计输入 token |

三种任务都会返回这两个分项。不涉及的分项返回 0，不省略字段。没有 `completion_tokens_details` 对象时，总用量按 0。几何和纹理各自结算，不能用总 token 乘一个单价。实际数字以本响应为准；每个生效档位对应固定 token 值，见计费。

## 查询任务列表

`GET /api/v3/contents/generations/tasks`

查询指定接入点下、这把 Key 有权看见的 Seed3D 3.0 任务。支持按状态和服务等级筛选，游标分页。窗口同样是最近 7 天。

这是 3.0 的新列表，和 2.0 不兼容：

| 2.0 | 3.0 |
| --- | --- |
| `filter.model` | Query 顶层必填 `model`，值是接入点 ID |
| `page_num` / `page_size` | `after` / `limit`。响应看 `has_more`，下一页把 `last_id` 原样传入 `after` |
| `filter.status` | `filter.statuses`，可多选 |
| `filter.task_ids` | 不再支持 |
| 响应 `items`、`total` | 响应 `data`。不再返回精确总数 |

### 请求

参数都在 Query。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `model` | string | 是 | — | 接入点 ID，`ep-` 开头。不是 `doubao-seed3d-3-0-261128` |
| `limit` | integer | 否 | 20 | `[1, 100]` |
| `after` | string | 否 | — | 上一页的 `last_id`。首次不传。该任务已删除或超出 7 天窗口时报错 |
| `order` | string | 否 | `desc` | 按 `created_at`。`desc` 从新到旧，`asc` 从旧到新 |
| `filter.statuses` | string[] | 否 | — | `queued`、`running`、`cancelled`、`succeeded`、`failed`。没有 `expired`。多值写成 `filter.statuses[]=queued&filter.statuses[]=running` |
| `filter.service_tier` | string | 否 | `default` | 3.0 只有 `default` |

连续翻页必须保持同一把 API Key、同一个 `model`、同一组筛选和同一个 `order`。

首次查询：

```bash
curl -X GET "https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks?model=<ENDPOINT_ID>&limit=2&order=desc" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ARK_API_KEY"
```

`has_more` 为 true 时，用上一页 `last_id` 作为 `after` 继续。为 false 时停止。

### 响应

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `data` | object[] | 本页任务。无匹配时为 `[]` |
| `first_id` | string 或 null | 本页第一条的 ID。`data` 为空时为 null |
| `last_id` | string 或 null | 本页最后一条的 ID，作为下一页 `after`。`data` 为空时为 null |
| `has_more` | boolean | 是否还有下一页。`data` 为空时为 false |

`data[]`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 方舟任务 ID，也可作为 `after` |
| `model` | string | 实际模型名和版本。Agent Plan 可能返回不带版本号的虚拟模型 ID |
| `content` | object | 产物。`file_url` 过期后不会重新签发，需及时保留 |
| `service_tier` | string | 服务等级 |
| `status` | string | `queued` / `running` / `cancelled` / `succeeded` / `failed`。列表状态没有 `expired` |
| `created_at` | integer | Unix 秒 |
| `updated_at` | integer | Unix 秒 |
| `usage` | object | 与单任务查询同一套分项。不同模型的用量字段可能不同 |
| `error` | object 或 null | 成功为 null，失败为错误对象，含 `code`、`message` |

列表不返回 `geometry_quality`、`texture_resolution`、`file_format`、`priority`、`execution_expires_after`、`safety_identifier`。这些只在单任务查询里出现。

官方示例里的三种用量（原始 token，不是 K）：

| 形状 | `geometry_tokens` | `texture_tokens` | `completion_tokens` | 对应档位 |
| --- | --- | --- | --- | --- |
| 只有几何 | 18000 | 0 | 18000 | 几何 `medium` |
| 几何加纹理 | 34000 | 24000 | 58000 | 几何 `high` + 纹理 `4k` |
| 只有纹理 | 0 | 24000 | 24000 | 纹理 `4k` |

示例本身没有标注档位。上表右列是用计费表反推的。

网关不代理这条接口。客户端查看本网关提交的任务，用网关任务记录。

## 取消或删除

`DELETE /api/v3/contents/generations/tasks/{id}`

路径参数 `id` 必填。取消排队和删除记录是两种操作，由当前状态决定。成功时 HTTP 200，响应体是空对象 `{}`。文档没有给出不支持时的错误体。

| 当前状态 | 是否允许 | 操作 | 之后 |
| --- | --- | --- | --- |
| `queued` | 是 | 取消排队 | 状态变为 `cancelled`。该状态 24 小时后被上游自动删除，且不能再对它调用 DELETE |
| `running` | 否 | — | 状态不变 |
| `succeeded` | 是 | 删除上游记录 | 之后不能再查询 |
| `failed` | 是 | 删除上游记录 | 之后不能再查询 |
| `cancelled` | 否 | — | — |
| `expired` | 是 | 删除上游记录 | 之后不能再查询 |

### 为什么插件不接这条接口

这是 new-api 任务插件主机的限制，不是方舟的限制。

插件路由只有 `submit`、`query`、`dynamic`。声明里可以写 HTTP 方法 `DELETE`，但没有一种类型会向上游发删除：

- `query` 只按网关里已保存的任务渲染响应
- `submit` 会新建任务并扣费
- 现有插件都没有注册 `DELETE`。任务管理接口也只有查询

因此 `seed3d` 不注册这条路由。有人直接在方舟上取消一个排队任务后，网关下一次轮询会看到 `cancelled`，按失败结算并退回预扣。删除已结束的上游记录不影响网关任务行和账单，只是此后上游查询会失败，网关仍保留最后一次快照。

要在网关上提供取消和删除，需要改任务插件主机，而不是只改插件脚本：

- 增加一种取消路由，插件才能声明 `DELETE /api/v3/contents/generations/tasks/:task_id`
- 按网关任务 ID 找到上游任务 ID，用渠道密钥调用插件给出的删除请求
- `queued` 被取消后，本地标成失败并退回预扣
- `succeeded`、`failed`、`expired` 只删除方舟记录，网关任务行和账单保留
- `running` 和已经是 `cancelled` 的，把上游拒绝原样返回

## 计费

Seed3D 3.0 按生成用量计费。几何和纹理分别计量、分别结算。

```text
单次费用 = 几何 token × 几何单价 + 纹理 token × 纹理单价
```

每次任务按实际生效档位使用固定 token 值。结算数字以查询响应里的 `usage.completion_tokens_details.geometry_tokens` 和 `texture_tokens` 为准。

| 任务 | 几何 | 纹理 |
| --- | --- | --- |
| 图生白模 | 按实际 `geometry_quality` | 不涉及，`texture_tokens` 为 0 |
| 图生带纹理 | 按实际 `geometry_quality` | 按实际 `texture_resolution` |
| 白模贴纹理 | 不涉及，`geometry_tokens` 为 0 | 按实际 `texture_resolution` |

`face` 和 `geometry_detail` 不改变 token。

文档用量单位是 K tokens/次。接口和预扣使用原始 token，等于 K 乘 1000。单价列在截图里是合并单元格；下表每一行都满足 `K × 0.08 = 费用`。

| 计费项 | 档位 | 文档用量 | 原始 token | 单价 | 费用 |
| --- | --- | --- | --- | --- | --- |
| 几何 | `low` | 14 K | 14000 | 0.08 元/千 tokens | 1.12 元 |
| 几何 | `medium` | 18 K | 18000 | 0.08 元/千 tokens | 1.44 元 |
| 几何 | `high` | 34 K | 34000 | 0.08 元/千 tokens | 2.72 元 |
| 几何 | `xhigh` | 42 K | 42000 | 0.08 元/千 tokens | 3.36 元 |
| 几何 | `ultra` | 182 K | 182000 | 0.08 元/千 tokens | 14.56 元 |
| 纹理 | `4k` | 24 K | 24000 | 0.08 元/千 tokens | 1.92 元 |
| 纹理 | `8k` | 36 K | 36000 | 0.08 元/千 tokens | 2.88 元 |

几何和纹理目前同价，都是 0.08 元/千 tokens，即 80 元/百万 tokens。两边仍是两个计费项。未传 `texture_resolution` 时按 `4k`。

组合费用示例：

| 请求 | 预扣 token | 官方费用 |
| --- | --- | --- |
| 图生白模 `low` | 几何 14000 | 1.12 元 |
| 图生白模 `medium` | 几何 18000 | 1.44 元 |
| 图生白模 `ultra` | 几何 182000 | 14.56 元 |
| 图生带纹理 `high` + `4k` | 34000 + 24000 | 2.72 + 1.92 = 4.64 元 |
| 图生带纹理 `ultra` + `8k` | 182000 + 36000 | 14.56 + 2.88 = 17.44 元 |
| 白模贴纹理 `4k` | 纹理 24000 | 1.92 元 |
| 白模贴纹理 `8k` | 纹理 36000 | 2.88 元 |

### 插件用量字段

用法模式只声明两个 token 字段：

| 字段 | 说明 |
| --- | --- |
| `geometry_tokens` | 几何生成单价 |
| `texture_tokens` | 纹理生成单价 |

提交时按请求档位预扣：图生白模只预扣几何，图生带纹理两项都预扣，白模贴纹理只预扣纹理。成功后改用查询响应里的两个分项结算。响应中的实际档位和请求不一致时，以响应为准。失败、取消、超时退回预扣。

展示用示例（不影响结算）：

| 标签 | `geometry_tokens` | `texture_tokens` |
| --- | --- | --- |
| `low · 白模` | 14000 | 0 |
| `high · 4k` | 34000 | 24000 |
| `白模贴纹理 · 4k` | 0 | 24000 |
| `ultra · 8k` | 182000 | 36000 |

插件不写人民币金额。管理员表达式按百万 token 填单价，官方折算是 80 元/百万 tokens。本仓库内置价的单位是美元/百万 tokens。接入文档没有汇率，插件里不写死美元价。

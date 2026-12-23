---
locale: zh-CN
---
# Translation

Google Cloud Translation 接入预览版。0.2.2 需要支持失败用量结算及 credit 显示单位的升级宿主；不代表全部能力已经完成真实 Google 生产验证。

## 渠道设置

安装 `translation`，创建名称为 **Translation** 的 type-61 任务插件渠道并绑定本插件，配置模型 `google-translation`。默认地址为 `https://translation.googleapis.com`，也接受官方的 `https://translate.googleapis.com` 别名。为保护凭证，拒绝非 Google 地址和 HTTP。

渠道密钥填写完整的 Google Cloud 服务账号 JSON，与 Vertex AI 使用的凭证格式一致。复用宿主现有的 `oauth2_jwt` 签名、令牌交换及缓存，由宿主提供 Bearer 请求头；插件不另建鉴权流程，也不把私钥放入任务状态。Google 项目需要启用 Cloud Translation、结算和相应 IAM 权限。离线测试未验证这些配置或真实凭证有效性。

项目始终取自宿主提供的服务账号项目，插件固定使用 `us-central1`。调用方不需要传项目或区域，也不能切换。渠道不再提供 `project`、`resourceProjects` 配置。可选 `quotaProject` 仅用于计费归属，不允许切换资源项目。用户组、渠道权限和任务归属仍由宿主检查。

Cloud Storage 输入和输出地址必须匹配管理员配置的 `storagePrefixes`，例如 `gs://my-bucket/translation/`，前缀必须以 `/` 结束。存储对象上传下载和 IAM 管理属于其他 Google API，不在 Translation 接口目录内。

## 模型与接口

- `POST /translation/v1/invoke`：调用指定方法；同步结果立即完成，异步结果保存为任务。
- `GET /translation/v1/tasks/{task_id}`：查询属于当前用户的宿主任务。
- `GET /translation/v1/methods`：查看完整的方法目录。

目录来自 2026 年 12 月 18 日获取的 Google 官方公开 Discovery 描述：v3 共 51 条、v3beta1 共 21 条、v2 共 5 条方法/HTTP 动词记录。版本别名不代表不同产品能力。覆盖文本翻译、语言检测、支持语言、罗马化、音译参数、翻译优化、文档及批量翻译、自适应数据集/文件/句子、术语表/条目、训练数据集/样本/模型、区域和 Operation。Google 请求及响应的 JSON 字段保留，协议中的相对资源名由插件补齐项目和区域，宿主模型不会覆盖请求体中的 Google 模型。

`method` 填目录中的版本前缀 ID，`params` 填 `glossaries/ID`、`datasets/ID`、`models/ID` 等相对资源名，`query` 填查询参数，`body` 填 Google JSON 请求。查询数组表示重复参数。拒绝未知方法、任意 URL/请求头和查询串凭证。付费方法不接受可能裁掉结算证据的 `fields` 局部响应。

当前是**统一调用包装接口**，不是 Google 原始 REST 地址，也不能直接替换 Google SDK 的服务地址。响应包含 `task_id`、`status`、`data`、`billing_evidence`。Google 资源名和 Operation 名保留在 `data` 内；宿主查询使用宿主任务 ID。Operation get/wait 是即时快照，不会重复创建同一个付费作业。取消或删除请求不会把原作业伪装为成功。

普通方法的项目/区域 parent 自动补齐；body 和 query 的模型、术语表、数据集也可使用相对资源名。兼容与渠道一致的完整资源名，但拒绝其他项目或区域，包括固定区域外的已有 Operation。项目级翻译别名会转发到固定区域端点。

## 调用安全边界

使用规范的 lowerCamelCase 协议字段；原始 snake_case 字段及两种写法的冲突会在发送前被拒绝。文本、labels、模型/术语表映射的键不会被改写，协议字段仍受项目及 Storage 白名单约束。全空文本请求会在发送前被拒绝，避免把 Google 最少一字符收费误计为零；空字符串与非空内容混合时仅按实际输入码点计量。

Operation get/wait/cancel/delete 必须传顶层 `originTaskId`（原作业返回的宿主任务 ID），不得传 `params.name`。宿主校验用户及 API Token 归属并固定原渠道；驱动只使用宿主解析的 Google Operation 名称，API 版本须与原任务一致。示例：`{"method":"v3.projects.locations.operations.get","originTaskId":"GATEWAY_TASK_ID"}`。不开放项目级 Operation list，也不支持管理宿主外创建的 Operation；查自己的任务请使用 `/translation/v1/tasks/{task_id}`。

已校验固定项目的提交响应可能返回 Google 数字项目编号；插件校验原位置，并只为该任务冻结返回的 Operation 名称。它不会把编号开放为后续任意请求的项目别名。轮询只能使用被冻结的同一任务名。正式多区域地址 `https://translate-eu.googleapis.com`、`https://translate-us.googleapis.com` 也可使用，仍仅允许 HTTPS 和默认端口；这些地址仍受同一固定资源区域限制。

取消/删除仍须显式启用渠道开关；该开关不是用户授权的替代。删除前完整保留计费证据尚未实现，删除后可能只能保留预扣，生产环境不要启用删除。

## 计费

启用前配置 `google-translation` 的插件专属价格。插件不内置厂商价格或默认扣费。API v1 的 `credit` 只承载真实数量，不表示金额、token 或百万字符。字符、页和小时使用本插件的本地化显示单位，配置单价时必须使用每一字符、每一页、每一小时的对应数量尺度。

| 字段 | 数量来源 |
| --- | --- |
| `nmt_characters`、`automl_characters` | 同步文本/检测输入的 Unicode 码点；单模型类别批量作业的上游已翻译字符；XLSX 按字符计量 |
| `llm_input_characters`、`llm_output_characters` | 输入码点与完成后的译文码点，不叠加术语表译文和普通译文 |
| `adaptive_input_characters`、`adaptive_output_characters` | 自适应翻译输入及输出码点 |
| `romanization_characters` | 罗马化输入码点 |
| `refinement_input_characters`、`refinement_output_characters` | 源文加原译文码点，以及优化后的译文；须先核实优化接口计价规则 |
| `nmt_document_pages`、`automl_document_pages` | 管理员配置的同步预留页数，或单类别批量作业上游 `totalBillablePages` |
| `training_hours` | 管理员预留数量；Translation 响应不能证明真实计费训练时长 |

输出使用 `outputCharacterReservation` 预留，再按真实输出结算。文档、批量和训练必须明确配置预留数量，数量不能超过宿主上限。批量预留乘以目标语言数；Google 返回的完成汇总已经包含该倍数，不能再乘。批量文档使用 `totalBillablePages`、`totalBillableCharacters`，不使用全部文档字符冒充计费字符。

规范的带类型批量计数遵循 protobuf 省略零值语义；未标明类型的缺失计数仍视为未知。未知或非法实际用量保留预扣，不伪造零用量。同步文档、训练、混合模型批量任务及批量 LLM 输出缺少足够的逐请求计量证据，当前不能宣传为精确上游计费，预览版保留预留数量并明确这一限制。宿主预估不是 Google 账单，也不包含其按月抵扣和折扣。

## 宿主要求与剩余限制

- 增加通用原生资源调用，兼容 Google 原始 GET/POST/PATCH/DELETE 路由和空请求体，不把每次资源操作都当作提交任务。
- 升级宿主已支持按提交时冻结的策略结算失败/取消的实测部分用量，状态仍为 FAILURE。实测零值保留；实际证据缺失或不足时保留预扣，不伪造免费结果。旧插件和旧任务继续按原有规则退款。
- 增加可信的文档/训练/分模型计量证据、完整的逐请求计量核验，以及资源授权、结果保留和合理响应大小限制。

`allowPaidAsync`、`allowOperationCancellation`、`allowResourceManagement` 默认关闭。资源变更仅应在权限受限的专用渠道启用。完成端到端验证前，不要在生产开启付费异步和取消功能。当前宿主也可能超时中止较长的 Operations.wait 请求。`retainResult: false` 允许较大的即时响应，但不保留该响应用于后续查询。

## 示例

向网关发送网关 API Token，不要发送 Google 服务账号凭证：

```bash
curl https://gateway.example/translation/v1/invoke \
  -H 'Authorization: Bearer GATEWAY_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"method":"v3.projects.locations.translateText","body":{"contents":["Hello"],"targetLanguageCode":"zh-CN","mimeType":"text/plain"}}'
```

`data` 是 Google 响应。异步 Operation 使用返回的宿主任务 ID 查询 `/translation/v1/tasks/{task_id}`。Google 错误和失败作业保留失败状态；取消不会抹除已经翻译的结果。

参考：[REST API](https://docs.cloud.google.com/translate/docs/reference/rest)、[鉴权](https://docs.cloud.google.com/translate/docs/authentication)、[计费数量定义](https://cloud.google.com/translate/pricing)、[批量翻译](https://docs.cloud.google.com/translate/docs/advanced/batch-translation)、[官方协议](https://github.com/googleapis/googleapis/blob/master/google/cloud/translate/v3/translation_service.proto)。凭证保护采用 [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)、[Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) 和 [OAuth2](https://cheatsheetseries.owasp.org/cheatsheets/OAuth2_Cheat_Sheet.html) 中的 TLS、凭证不落日志及明确范围约束；不代表经过 ASVS 合规审计。离线测试未验证令牌过期刷新或 Google IAM。

适用的 [OWASP ASVS 5.0.0](https://asvs.owasp.org/) 参考包括 V12.3.1（服务通信加密）及 V13.3.1（后端凭证管理）。插件验证出站 HTTPS 地址，并排除任务状态中的凭证。宿主凭证存储、轮换与失效尚未验证，不声明完整 ASVS 合规。规范计数的默认值遵循 [ProtoJSON](https://protobuf.dev/programming-guides/json/)。

0.2.2 声明 `task-failure-usage@1`、`credit-unit-label@1` 和 `settleFailureUsage: true`。旧宿主会拒绝安装，不能手工删除声明绕过检查。需配置插件专属用量表达式；按次价格不支持该失败计量策略。

Operation 授权遵循 OWASP [Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) 与 [IDOR Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html) 的服务端对象归属校验、默认拒绝及逐请求验证要求；不宣称完整 ASVS 合规。

## 任务 action 兼容性

调用接口仍使用完整的 Google 方法 ID。只有超过 40 个字符的方法 ID 才使用缩短后的内部任务 action，较短 action 保持原值。Operation 引用同时识别旧版完整 action 和新版短 action，本次更新无需调整请求或价格配置。

文档方法仍需在渠道中明确配置预留数量。本版本不会假定所有文档只有一页，也不会虚构实测用量。

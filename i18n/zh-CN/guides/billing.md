---
i18nSource: 9b70935eb68b9dc1
title: 定价与用量
description: 查看当前模型定价，检查任务成本，并安全管理 SandBase 账单。
---

# 定价与用量 {#pricing-and-usage}

SandBase 采用按量付费计费。模型可用性、价格公式、缓存倍率以及特定能力的收费都可能独立变化，因此集成应读取实时元数据，而不是依赖复制出来的价格表。

## 每日免费 API 调用 {#daily-free-api-calls}

每个组织每个 UTC 日可获得 100 次免费的数据 API 调用（搜索、社交、抓取、电商、金融）。该额度由所有符合条件的数据 API 以及该组织的所有密钥共享，并在 UTC 00:00 重置。LLM 和媒体模型不符合条件。部分数据 API 也不符合条件：更昂贵或按公式计费的接口，例如某些批量端点、爬取端点、小红书 PGY，以及抖音星图 `kol-*` 路由，会从第一次调用开始计费。要检查某个工具，请运行 `sandbase_inspect`：符合条件的工具会带有 `pricing.free_quota`，没有该字段的工具始终会计费。

- 在额度内的调用不收费，余额为零的组织也仍可使用。
- 超过第 100 次调用后，符合条件的调用仍可继续工作，并按工具显示的价格按次计费。它们不会因为额度用尽而被拒绝或限流。
- 未使用的调用不会结转到下一天。

在 [SandBase MCP 工具](/setup/) 中，`sandbase_inspect` 会用 `pricing.free_quota`（`daily_limit`、`scope`、`resets`）标记符合条件的工具。`sandbase_account` 会将今天的额度以 `free_api_quota` 返回，并包含 `daily_limit`、`used_today`、`remaining` 和 `resets_at`；当计数暂时不可用时，会省略 `used_today` 和 `remaining`。在一次运行结算后，`sandbase_run` 和 `sandbase_run_get` 会报告 `free_quota_status`：`free`（由额度覆盖）、`overage`（在额度用尽后计费）或 `degraded`（由于额度计数不可用而未计费）。

## 在 Console 中管理计费 {#manage-billing-in-the-console}

使用 **Developer → Billing** 查看余额、购买积分、设置自动充值、兑换优惠券，并管理组织可用的计费设置。打开 **Developer → Activities → Usage** 可查看组织级别的请求、token 和成本汇总。

::: info 公共 API 边界
余额、充值、计费导出以及组织级用量端点目前不属于受支持的公共 API。不要自动化 Console 网络请求，也不要依赖内部 Console 路由。
:::

## 读取当前模型定价 {#read-current-model-pricing}

首先发现一个已启用的模型：

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

然后请求其完整模型卡：

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

列表端点针对发现场景进行了优化，故意省略了详细的 token、缓存和推理价格。请从详情响应中的 `model_card` 读取所选模型的详细定价。不存在适用于每个 LLM、媒体模型、嵌入模型或 API 能力的通用公式。

## 检查某个任务的记录成本 {#check-one-task-s-recorded-cost}

当某个操作返回任务 ID 时，请查询其结算记录：

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

响应会区分当前的 `cost` 与 `estimated_cost`，并报告结算是否最终完成。在 `settled` 为 `true` 之前，不要将 `cost` 用于计费对账。任务记录是运维查询数据，而不是会计总账。请使用 **Developer → Activities → Usage** 下提供的计费记录和 CSV 导出进行对账及长期留存。

## 成本控制实践 {#cost-control-practices}

- 在启动新工作负载之前，先解析当前模型卡。
- 检查 `capability_tags`、`supported_modes` 和 `unified_schema`；更便宜的替代方案只有在支持所需的输入和输出行为时才有用。
- 限制不必要的提示上下文，并在所选模型支持时设置合适的输出 token 上限。
- 将缓存视为模型特定行为。请检查模型卡和返回的用量字段，不要假设存在全局统一折扣。
- 仅为任务成本查询记录任务 ID；对于异步 `/v1/run` 工作，请记录返回的不透明 run ID，并且只在状态为 `pending` 或 `running` 时轮询 `GET /v1/run/{id}`。
- 使用 Console 中为组织提供的支出控制。

## 支付错误 {#payment-errors}

当组织无法为请求提供资金时，API 操作可能返回 HTTP `402`。不同 API 兼容层的错误封装各不相同，因此应处理 HTTP 状态码和文档化的错误对象，而不是匹配某一条消息字符串。在 Console 中解决计费问题后，请根据该操作的幂等性和恢复规则重试。

视频提交在开始前也会根据其预估成本进行检查。单次充值 $10 或以上会提升你的账户等级，从而允许更多任务同时运行以及更多每分钟请求数。参见 [并发限制](/guides/concurrency-limits) 和 [速率限制](/guides/rate-limiting)。

参见 [模型与定价](/for-agents/models)、[任务成本](/api-reference/tasks/cost) 和 [错误](/api-reference/errors) 了解当前的公共契约。
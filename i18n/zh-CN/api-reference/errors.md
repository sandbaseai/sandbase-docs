---
i18nSource: 71b2b38016497f33
title: API 错误
description: 根据 HTTP 状态、端点类别、文档化的响应格式和重试安全性处理 SandBase API 错误。
---

# API 错误 {#api-errors}

SandBase 使用标准 HTTP 状态码，但不会暴露一个统一的错误体。请先根据 HTTP 状态分支处理，然后解析你所调用端点文档中定义的响应 schema。不要要求每个错误都包含 `code`、`param`、`message` 或 `request_id`。

## 响应形状 {#response-shapes}

核心中间件和部分 `/v1/*` 端点返回扁平错误：

```json
{"error":"organization rate limit exceeded"}
```

Agents 平台资源（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、`/v1/skills*`）返回一个带有稳定 `code` 的 OpenAI 风格对象。参见 [Agents 平台错误](#agents-platform-errors)：

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API（`/events/webhooks*`）返回 `{"code":<http status>,"message":"..."}`。参见 [Webhooks](/api-reference/webhooks#authentication-and-errors)。

兼容 OpenAI 的端点保留 OpenAI 兼容的封装。`POST /v1/messages` 保留 Anthropic 兼容的封装：

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

请使用 [OpenAPI 规范](/openapi.yaml) 查看公开操作的确切状态码和 schema。

## HTTP 状态处理 {#http-status-handling}

| 状态 | 典型含义 | 客户端操作 |
|---|---|---|
| `400` | 输入无效或参数不受支持 | 使用该端点和所选模型 schema 修正请求。 |
| `401` | 凭证缺失、无效、已撤销或已过期 | 替换或轮换凭证；不要在不变更的情况下重试。 |
| `402` | 请求无法获得资金支持，或已达到消费限制 | 在重试前解决余额或密钥限制。 |
| `403` | 凭证缺少权限，或兼容性端点将消费失败映射为 403 | 检查端点特定的封装并使用已授权的密钥。 |
| `404` | 调用方不可用该模型或资源 | 验证当前的模型 ID 或资源 ID。 |
| `409` | 资源状态冲突 | 在决定是否可以安全重试之前读取最新状态。 |
| `422` | 语义上无效的资源输入 | 更正文档中定义的字段值。 |
| `429` | 组织每分钟请求限制或并发限制 | 当操作可安全重复时，使用有上限的退避和抖动重试。 |
| `500`, `502`, `503`, `504` | SandBase 或上游故障 | 仅当操作可安全重复时重试。 |

并非每个端点都会在此表中记录所有状态。该操作的 OpenAPI 响应映射具有权威性。

## 认证错误 {#authentication-errors}

文档中定义的认证消息包括：

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

在作用域之外使用的 scoped key 会返回 `403`，并带有一个嵌套 body：`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents 平台资源在它们自己的封装中返回相同的 `code`。

标准端点请使用 `Authorization: Bearer $SANDBASE_API_KEY`。`POST /v1/messages` 也接受 `x-api-key`；协议兼容的 Google 端点会记录其自身支持的密钥头。

已撤销的密钥无法重新启用。请创建替代密钥，更新使用该密钥的应用，验证其可用性，然后移除所有仍然引用旧密钥的地方。

## 限流 {#rate-limits}

`organization rate limit exceeded`（`429`）表示你的组织已达到其 LLM 每分钟请求限制，所有 API 密钥共享该限制。默认值取决于你的账户等级；SandBase 为你的组织设置的限制会覆盖默认值。图像和免费模型（`:free`）请求有各自的每分钟限制；它们的 `429` 消息以 `Image rate limit reached` 或 `Free model rate limit reached` 开头，并会说明限制以及可提升该限制的充值。协议兼容端点会在它们自己的封装中返回这些错误。有关具体数值，请参见 [限流](/guides/rate-limiting#default-limits-by-account-level)。

如果响应包含 `Retry-After`，请遵守它。否则请使用带抖动的有上限指数退避。有关请求平滑模式，请参见 [限流](/guides/rate-limiting)。

任务提交还有两个额外检查。`organization concurrency limit exceeded`（`429`）表示你的组织当前已有的进行中任务数量已达到账户等级允许的上限；当某个运行中的任务完成后会解除。对于 Bronze 和 Silver，它适用于 `POST /v1/run` 和 `/v1/api/*` 上的所有模型类型，以及其他端点上的视频提交。对于 Gold 和 Platinum，仅统计视频任务。`insufficient credit for estimated video cost`（`402`）表示预估成本高于你的余额加信用额度；请先充值再重试。参见 [并发限制](/guides/concurrency-limits)。

## 重试安全性 {#retry-safety}

请按以下决策顺序处理：

1. 确定该操作是否已经产生了外部可见的影响。
2. 不要重试未变更的 `400`、`401`、`402`、`403`、`404` 或 `422` 请求。
3. 对于 `409`，在重试前读取当前资源状态。
4. 仅对 `429` 和临时性的 `5xx` 响应进行少量、有上限的重试。
5. 在重复创建、触发、上传或外部动作请求之前，确认该操作是幂等的，或者你的应用可以协调重复项。

合适的延迟为：

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Agents 平台错误 {#agents-platform-errors}

Agents、Sessions、Skills、MCP connections 和 Secrets 返回同一个封装。对于大多数代码，`message` 是固定的、安全的句子；`invalid_request` 可能包含简短说明，例如哪种输入形状或选项不受支持。应根据 `code` 分支处理，而不是根据 `message`。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` 在 401 时为 `authentication_error`，在 5xx 时为 `server_error`，其他情况为 `invalid_request_error`。

| HTTP | `code` | 含义 | 处理方式 |
|---|---|---|---|
| 400 | `invalid_request` | 格式错误或未知字段、验证失败，或不支持的选项 | 修复请求；不要在不变更的情况下重试 |
| 400 | `skill_not_found` | 引用的 Skill 或版本不可用 | 修复 Agent 的 `skills` |
| 401 | `unauthorized` | 缺少、无效或冲突的 API key headers | 检查 `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | key 消费限额或组织余额已耗尽 | 添加 credits 或提高限额 |
| 403 | `insufficient_scope` | 该 key 受 scope 限制，不能使用 Agents 资源 | 使用由 Console 创建的标准 key |
| 403 | `org_disabled` | 该组织不允许运行 Agents | 联系 support |
| 404 | `not_found` | 该资源在你的组织中不存在 | 检查 ID |
| 409 | `conflict` | 过期的 `row_version`、不允许该更改的状态，或使用不同 body 重用了 `Idempotency-Key` | 重新读取资源，然后再决定 |
| 409 | `session_input_pending` | 先前输入仍在传递中 | 等待；不要使用新的 key 重新发送 |
| 409 | `session_input_expired` | 输入接收已过期 | 再次发送前检查历史记录 |
| 409 | `session_environment_unavailable` | 执行环境不可用 | 等待或创建新的 Session |
| 413 | `request_too_large` | 请求 body，或由其冻结的 Session 配置，超过了大小限制 | 发送更小的 body；不要在不变更的情况下重试 |
| 429 | `quota_exceeded` | Agents 配额已超出 | 稍后重试 |
| 502 | `executor_rejected`, `executor_contract_error` | 执行层拒绝了请求或返回了意外响应 | 检查 Agent 配置，然后重试 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 某个依赖项暂时不可用 | 使用退避策略并带上相同的 `Idempotency-Key` 重试 |

`skill_runtime_incompatible` 也可能出现；它会以 503 返回，消息为 `internal error`。

## 流式传输失败 {#streaming-failures}

流开始后，错误可能会以该协议的流格式到达，而不是作为新的 HTTP 响应。应将该流视为不完整，保留应用所需的任何部分输出，并且仅在重新生成请求是安全的情况下重试。不要假设每个 provider 都会发出相同的终止事件或完成原因。

## 运维调试 {#operational-debugging}

记录 endpoint、HTTP status、所选 model 或 resource ID、timestamp，以及服务器返回的任何安全 request identifier。绝不要记录 authorization headers、API keys、credential values 或敏感 prompt 内容。

使用 [Developer → Activities](https://www.sandbase.ai/console/activities) 检查组织请求历史。报告持续性故障时，请包含已脱敏的 request metadata 和最小可复现请求。

## 另请参阅 {#see-also}

- [Authentication](/api-reference/authentication)
- [Errors and retries](/guides/error-handling)
- [Rate limits](/guides/rate-limiting)
- [AI-readable Error Guide](/for-agents/errors)
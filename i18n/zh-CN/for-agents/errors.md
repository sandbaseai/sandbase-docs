---
i18nSource: 5a1c3cd4c6fe37bc
title: AI 可读错误指南
description: 按端点类别、HTTP 状态、重试安全性和已记录的响应格式处理 SandBase API 错误。
---

# AI 客户端的错误处理 {#error-handling-for-ai-clients}

SandBase 不提供单一通用的错误 schema。应先根据 HTTP 状态分支处理，再解析该端点族文档中定义的响应结构。不要假设每个响应都包含 `code`、`param`、`request_id` 或特定的消息字符串。

## 公共响应结构 {#public-response-shapes}

核心 `/v1/*` 中间件以及若干模型或资源端点返回扁平错误：

```json
{"error":"organization rate limit exceeded"}
```

Agents 平台资源（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、
`/v1/skills*`）返回带有稳定 `code` 的 OpenAI 风格对象。参见 [Agents 平台错误](#agents-platform-errors)：

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI 兼容网关保留 OpenAI 兼容的信封。`POST /v1/messages` 保留
Anthropic 兼容的信封：

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP 状态处理 {#http-status-handling}

| 状态 | 含义 | 客户端操作 |
|---|---|---|
| `400` | 输入无效或参数不受支持 | 使用所选端点和模型 schema 修正请求。 |
| `401` | 凭证缺失、无效、已撤销或已过期 | 替换或轮换凭证；不要在不变更的情况下重试。 |
| `402` | 请求无法获得资金支持，或已达到消费上限 | 在重试前先解决计费或密钥限制。 |
| `403` | 凭证缺少权限，或兼容性表面将消费失败映射为 403 | 检查文档中的信封并使用有授权的密钥。 |
| `404` | 未找到模型或资源 | 验证当前模型名称或资源 ID。 |
| `409` | 资源状态冲突 | 在决定是否可以安全重试之前，先读取最新的资源状态。 |
| `429` | 组织每分钟请求限制或并发限制 | 使用带上限的指数退避和抖动进行重试。 |
| `500`、`502`、`503`、`504` | SandBase 或上游临时故障 | 仅在操作可安全重复时重试。 |

## 身份验证和速率限制消息 {#authentication-and-rate-limit-messages}

文档中定义的身份验证消息包括：

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

在作用域之外使用的 scoped key 会返回 `403`，并带有嵌套 body：`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents 平台资源在其自己的信封中返回相同的 `code`。

LLM 速率限制消息为 `organization rate limit exceeded`（组织的每分钟请求限制，由其所有 API key 共享）。图像和免费模型（`:free`）限制会返回一条消息，说明限制以及可提高该限制的充值。当前 `429` 响应不包含 `Retry-After` 或 `X-RateLimit-*` 头。默认值取决于账户级别；参见 [速率限制](/guides/rate-limiting#default-limits-by-account-level) 和
[并发限制](/guides/concurrency-limits#default-limits)。

## 模型和资源查找 {#model-and-resource-lookup}

使用 `GET /v1/models` 发现已启用的模型 ID，并使用 `GET /v1/models/{id_or_name}` 在执行前检查模型。将资源 ID 视为不透明值，并通过相关的 list 或 get 操作进行验证。不要根据 ID 前缀构造不同的轮询 URL。

## 重试算法 {#retry-algorithm}

使用带抖动的受限指数退避：

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

应用以下规则：

- 在客户端计算出的延迟后重试 `429`；
- 仅对临时性的 `5xx` 响应重试少量、受限的次数；
- 不要重试未变更的 `400`、`401`、`402`、`403` 或 `404` 请求；
- 在重复任何创建、触发或外部动作请求之前检查幂等性；
- 当流失败时保留部分输出，并判断继续还是重启是否安全；
- 向调用方暴露最终 HTTP 状态和已清理的端点特定错误。

## Agents 平台错误 {#agents-platform-errors}

Agents、Sessions、Skills、MCP connections 和 Secrets 返回同一种信封。对于大多数 code，`message` 是固定且安全的句子；`invalid_request` 可能带有简短说明，例如哪种输入形状或选项不受支持。应根据 `code` 分支，而不是根据 `message`。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` 在 401 时为 `authentication_error`，在 5xx 时为 `server_error`，其他情况为 `invalid_request_error`。

| HTTP | `code` | 含义 | 该怎么做 |
|---|---|---|---|
| 400 | `invalid_request` | 字段格式错误或未知、验证失败，或不受支持的选项 | 修正请求；不要在不变更的情况下重试 |
| 400 | `skill_not_found` | 引用的 Skill 或版本不可用 | 修正 Agent 的 `skills` |
| 401 | `unauthorized` | API key 头缺失、无效或冲突 | 检查 `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | key 消费上限或组织余额已耗尽 | 充值或提高上限 |
| 403 | `insufficient_scope` | 该 key 有作用域限制，不能使用 Agents 资源 | 使用标准的 Console 创建的 key |
| 403 | `org_disabled` | 组织不被允许运行 Agents | 联系支持 |
| 404 | `not_found` | 该资源在你的组织中不存在 | 检查 ID |
| 409 | `conflict` | 过期的 `row_version`、不允许该更改的状态，或使用不同 body 重用的 `Idempotency-Key` | 重新读取资源，然后决定 |
| 409 | `session_input_pending` | 先前输入仍在传递中 | 等待；不要用新的 key 重新发送 |
| 409 | `session_input_expired` | 输入接收已过期 | 再次发送前检查历史记录 |
| 409 | `session_environment_unavailable` | 执行环境不可用 | 等待或创建新的 Session |
| 413 | `request_too_large` | 请求 body，或由其冻结的 Session 配置，超过了大小限制 | 发送更小的 body；不要在不变更的情况下重试 |
| 429 | `quota_exceeded` | Agents 配额已超出 | 稍后重试 |
| 502 | `executor_rejected`, `executor_contract_error` | 执行层拒绝了请求或返回了意外结果 | 检查 Agent 配置，然后重试 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 某个依赖暂时不可用 | 使用退避并带相同的 `Idempotency-Key` 重试 |

`skill_runtime_incompatible` 也可能出现；它会以 503 返回，消息为 `internal error`。

## 流式失败 {#streaming-failures}

在流式响应已经开始后，失败可能会以协议的流格式到达，而不是作为新的 HTTP 状态。应将该流视为不完整，关闭它，保留应用所需的任何部分内容，并且仅在请求可安全重复时重试。

## 另请参见 {#see-also}

- [错误代码](/api-reference/errors) — 公共响应格式和常见 HTTP 状态
- [速率限制](/guides/rate-limiting) — 429 处理和请求平滑
- [错误与重试](/guides/error-handling) — 实现模式
- [身份验证](/api-reference/authentication) — 支持的凭证和密钥生命周期
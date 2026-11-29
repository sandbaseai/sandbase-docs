---
i18nSource: 1ca587f67952664e
title: API 身份验证
description: 使用 Bearer 令牌和受支持的协议兼容 API 密钥请求头对 SandBase API 进行身份验证。
---

# 身份验证 {#authentication}

SandBase 使用 API 密钥来验证公共 API 请求。本文档介绍支持的集成方式和密钥管理实践。Console 身份验证及其内部 API 不属于公共 API 合同的一部分。

## 身份验证方式 {#authentication-methods}

标准 SandBase `/v1/*` 端点需要 Bearer token。Anthropic Messages 和兼容 Google Gemini 的操作也接受其原生、与 SDK 兼容的 API 密钥位置。

### Bearer token {#bearer-token}

在 `Authorization` header 中包含密钥：

```http
Authorization: Bearer sk-your-api-key
```

这是 OpenAI 兼容 SDK 使用的标准方式。

### Anthropic Messages: x-api-key header {#anthropic-messages-x-api-key-header}

在 `x-api-key` header 中包含密钥：

```http
x-api-key: sk-your-api-key
```

此 header 仅受 `POST /v1/messages` 支持。其他公共端点不会提取它；对于 Chat Completions、`/v1/run` 和资源 API，请使用 Bearer 身份验证。

### 优先级 {#priority}

仅对于 `POST /v1/messages`，当两个 header 都存在时，`x-api-key` 优先。

### 兼容 Google Gemini 的 API keys {#google-gemini-compatible-api-keys}

Gemini GenerateContent 和 Interactions 操作接受 `x-goog-api-key`、`Authorization: Bearer …` 或 `key` query parameter，且按该优先级顺序处理。建议优先使用 header，因为 query-string 凭据可能出现在日志和浏览器历史记录中。有关支持的路径，请参见 [Google Gemini](/api-reference/gemini-generate-content) 和 [Gemini Interactions](/api-reference/gemini-interactions)。

### 提取逻辑 {#extraction-logic}

标准端点仅读取 `Authorization: Bearer <key>`。Anthropic Messages 中间件先读取 `x-api-key`，然后回退到 Bearer header。Agents platform resources 接受 `Authorization: Bearer` 或 `X-API-Key`（见下文）。[webhook Events API](/api-reference/webhooks)（`/events/webhooks*`）也接受任一 header，并在两个都存在时使用 Bearer header。缺少受支持的凭据会返回 `401 Unauthorized`。

### Agents platform resources {#agents-platform-resources}

`/v1/agents*`（包括 `/v1/agents/sessions*`）、`/v1/mcp-connections*`、`/v1/secrets*`，
以及 `/v1/skills*` 接受任一 header 中的密钥：

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- 如果同时发送了 `Authorization: Bearer` 和 `X-API-Key`，它们必须携带相同的密钥；不同值会返回 `401 unauthorized`。重复任一 header 也会返回 401。
- `OpenAI-Beta` 是可选的。如果存在，其值必须为 `agents=v1`。
- 读取请求需要 `agents.read` 权限，写入请求需要 `agents.write`。标准 Console 创建的密钥同时具备这两项权限。SandBase 签发的限定范围密钥，例如 CLI Login keys，会返回 `403 insufficient_scope`。
- `402 spending_limit_exceeded` 表示该密钥的消费限额或组织余额已耗尽。
- 失败会使用 [Agents error envelope](/api-reference/errors#agents-platform-errors)，而不是下面展示的扁平 `{"error": "…"}` 形式。

## API key 格式 {#api-key-format}

新创建的 Console API keys 具有以下格式：

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| 组件 | 描述 |
|-----------|-------------|
| `sk-` | 标准 "secret key" 前缀 |
| `xxxx...` | 由 32 个随机字节生成的 64 个十六进制字符 |

旧版 `sk-sb-...` keys 在过期或被撤销之前仍可使用。客户端应将 keys 视为不透明字符串，
而不是根据其前缀或长度拒绝凭据。

::: warning
切勿在客户端代码、公共仓库或日志中暴露你的 API key。请将其视为密码。
:::

## 创建 API keys {#create-api-keys}

### 通过 Console {#via-console}

1. 登录 [SandBase Console](https://www.sandbase.ai/console)
2. 打开 **Developer → API Keys**
3. 点击 **New key**
4. 为该 key 提供一个描述性名称（例如 "Production Backend"、"Development"）
5. 立即复制该 key —— 它不会再次显示

### Key 属性 {#key-properties}

| 属性 | 描述 |
|----------|-------------|
| Name | 用于识别的人类可读标签 |
| Organization | 该 key 所属的组织 |
| Enabled | 该 key 是否处于活动状态 |
| Spending Limit | 可选的每个 key 消费上限 |
| Expires At | 可选的过期日期 |
| Created At | key 的创建时间 |

标准 Console 创建的 keys 使用组织级访问权限访问已文档化的公共 API。SandBase 签发的凭据，例如 CLI Login keys，可以携带受限范围。Console 不会为标准 keys 暴露用户选择的 scopes。

## Key 生命周期 {#key-lifecycle}

### Rotation {#rotation}

要轮换一个 key：

1. 在 Console 中创建一个新 key
2. 更新你的应用以使用新 key
3. 验证新 key 在生产环境中可用
4. 撤销旧 key

::: tip
务必先创建新 key，再撤销旧 key，以避免停机。
:::

### Revocation {#revocation}

被撤销的 keys 无法再验证新请求。API 会返回 `401 Unauthorized`，消息为：

```json
{"error":"API key has been revoked"}
```

### Expiration {#expiration}

keys 可以可选地设置过期日期。过期的 keys 会返回 `401 Unauthorized`，消息为：

```json
{"error":"API key has expired"}
```

## 端点身份验证要求 {#endpoint-authentication-requirements}

| Endpoint | Auth Method | Description |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | 兼容 OpenAI 的 Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents platform resources |

SandBase Console 使用单独的浏览器身份验证流程。其内部请求不是受支持的公共端点，且不得被集成使用。

## 组织隔离 {#organization-isolation}

API keys 以组织为范围。使用 key 进行身份验证时：

- 你只能访问属于你组织的资源
- 使用情况和计费按组织跟踪

## 错误响应 {#error-responses}

| HTTP Status | Message | Cause |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | 未提供 key |
| 401 | `invalid API key` | 数据库中未找到 key |
| 401 | `API key has been revoked` | key 已被禁用 |
| 401 | `API key has expired` | key 已过期 |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | 已达到 key 级消费限额；请检查该端点文档中的错误契约 |
| 403 | `API key is not authorized for this endpoint` | 在超出其范围的端点上使用了限定范围的 key |

这些消息会以扁平的 `{"error":"<message>"}` body 返回，`403` scope 错误除外。在 model 和 account
端点上，它们使用 `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`；
在 Agents platform resources 上，它们使用带有 `code` `insufficient_scope` 的 [Agents error envelope](/api-reference/errors#agents-platform-errors)。
## 安全最佳实践 {#security-best-practices}

### 要做 {#do}

- **将密钥存储在环境变量中** — 切勿在源代码中硬编码密钥
- **每个环境使用单独的密钥** — 为开发、预发布、生产使用不同的密钥
- **设置过期日期** — 选择适合你的安全策略的轮换周期
- **监控使用情况** — 在 Console 中检查是否有异常活动
- **仅对需要公共 API 访问的工作负载使用标准密钥** — 将受限的 CLI Login 凭据保留在其托管流程中

### 不要做 {#don-t}

- **不要将密钥提交到版本控制** — 将 `.env` 添加到 `.gitignore`
- **不要在无关应用之间共享同一个密钥** — 分离密钥可使轮换和事件响应更安全
- **不要在客户端代码中暴露密钥** — 始终通过你的后端进行代理
- **不要记录 API 密钥** — 在应用日志中对密钥进行脱敏

### 环境变量示例 {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## 按密钥限流 {#rate-limiting-by-key}

请求限制按组织的账户级别设置，并由其所有 API 密钥共享，因此创建更多
密钥不会提高限制。API 不会发送剩余配额头。

有关限制和处理 429 响应的详细信息，请参见 [限流](/guides/rate-limiting)。
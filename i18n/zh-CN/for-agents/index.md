---
i18nSource: eadadb3edba4094d
title: AI 可读文档
description: AI Agent 发现并使用 SandBase API 所需的一切——单页摘要。
---

# AI 友好型 API 概览 {#ai-friendly-api-overview}

::: info Session contract
一个 Session (`ses_*`) 运行一个已保存的 Agent 版本；请直接使用 `POST /v1/agents/sessions` 创建。运行时实例保持内部状态，且绝不会返回。
:::

> 面向人类和 AI agents 的简明参考。有关针对 LLM 摄取优化的纯文本版本，请参见 [`llms.txt`](https://www.sandbase.ai/docs/llms.txt)。

## 什么是 SandBase？ {#what-is-sandbase}

SandBase 是一个 AI agent 基础设施平台。一个 API key 即可访问已启用的 Models 和 APIs，覆盖语言、图像、视频、音频、搜索和数据，以及 Agent 工作流。请发现当前目录，而不是依赖固定数量。

## API 基础 URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## 认证 {#authentication}

所有请求都需要 Bearer token：

```
Authorization: Bearer sk-YOUR_KEY
```

请在 [Developer → API Keys](https://www.sandbase.ai/console/keys) 获取你的 key。

## 快速示例 {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## 核心 APIs {#core-apis}

| Method | Route | Description |
|--------|----------|-------------|
| `POST` | `/v1/chat/completions` | 兼容 OpenAI 的聊天；可选能力取决于所选模型 |
| `POST` | `/v1/messages` | 兼容 Anthropic 的 messages API |
| `POST` | `/v1/run` | 使用其模型特定 schema 提交模型生成 |
| `GET` | `/v1/run/{id}` | 轮询异步生成状态并检索结果 |
| `GET` | `/v1/models` | 列出已启用的逻辑模型；默认返回 LLM 类型 |
| `GET` | `/v1/models/{id_or_name}` | 获取模型详情、schema、能力和定价 |
| `GET` | `/v1/tasks/{task_id}/cost` | 获取任务成本和用量 |

## 其他 API 组 {#additional-api-groups}

除了核心生成 APIs 之外，SandBase 还提供用于 agent 生命周期管理的 APIs。有关常见工作流，请参见 [AI API Guide](./full)；有关完整契约，请参见 [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml)。

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | 创建并版本化已保存的 Agent 定义 |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | 运行一个 Agent、发送输入并流式传输实时事件 |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agent 挂载的版本化指令包 |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | 远程 HTTPS MCP tools 及其仅写入的 Bearer tokens |

Agents platform resources 接受 `Authorization: Bearer` 或 `X-API-Key`，并在失败时返回 `{"error":{"type","code","param","message"}}`。

## 定价模型 {#pricing-model}

按使用量付费。定价因模型而异，且可能独立于本页面变更：

- **模型定价**：从 `model_card` 读取所选模型当前的公式和单位
- **Token 定价**：当该模型声明时，可能包含输入、输出、缓存或 reasoning 组件
- **媒体和其他操作**：可能按每次请求、时长、分辨率或其他模型特定单位计费
- **Data APIs**（search、social、scraping、e-commerce、finance）：每个组织每天按 UTC 享有 100 次免费调用，且在所有符合条件的 data APIs 之间共享；之后按次计费，不会被阻止。在 MCP 中，符合条件的 tools 会在 `sandbase_inspect` 中显示 `pricing.free_quota`，而 `sandbase_account` 会返回 `free_api_quota`（`daily_limit`、`used_today`、`remaining`、`resets_at`）。请参见 [Daily free API calls](/guides/billing#daily-free-api-calls)。

使用 `GET /v1/models` 发现当前 model ID，然后在发送请求前检查 `GET /v1/models/{id_or_name}`。不要假设不同 providers 之间共享定价或缓存折扣。

当某个操作返回 task ID 时，请检查其记录的成本：

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## 速率限制 {#rate-limits}

LLM、图像和免费模型请求的每分钟限制，以及并发限制，取决于组织的
account level，并由其所有 API keys 共享。请参见 [Rate limits](/guides/rate-limiting#default-limits-by-account-level)。`429` 响应不包含 quota 或 `Retry-After` headers；请使用带抖动的有界
指数退避。请参见 [Error Guide](./errors)。

---

## 延伸阅读 {#further-reading}

- [AI API Guide](./full) — 核心工作流、请求/响应形状和 curl 示例
- [Models & Pricing](./models) — 实时 model 发现、定价和能力指南
- [Error Guide](./errors) — 文档化的响应形状、HTTP 处理和重试安全性
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — 机器可读的 OpenAPI 3.1

## 纯文本版本（供 AI agents 使用） {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | 精简摘要（约 60 行） |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | 扩展的 AI 导向 API 指南 |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 机器可读规范 |
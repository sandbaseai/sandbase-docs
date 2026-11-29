---
i18nSource: eadadb3edba4094d
title: AI 可讀文件
description: AI Agent 需要探索與使用 SandBase API 的一切資訊 — 單頁摘要。
---

# AI 友善的 API 總覽 {#ai-friendly-api-overview}

::: info Session contract
一個 Session (`ses_*`) 會執行一個已儲存的 Agent 版本；請直接使用 `POST /v1/agents/sessions` 建立。執行階段實例會維持在內部，且永遠不會回傳。
:::

> 供人類與 AI agents 使用的精簡參考。若要取得針對 LLM 輸入最佳化的純文字版本，請參閱 [`llms.txt`](https://www.sandbase.ai/docs/llms.txt)。

## SandBase 是什麼？ {#what-is-sandbase}

SandBase 是一個 AI agent 基礎架構平台。單一 API key 即可存取已啟用的 Models 與 APIs，涵蓋語言、圖片、影片、音訊、搜尋與資料，以及 Agent 工作流程。請直接探索目前的目錄，而不要依賴固定數量。

## API Base URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Authentication {#authentication}

所有請求都需要 Bearer token：

```
Authorization: Bearer sk-YOUR_KEY
```

請至 [Developer → API Keys](https://www.sandbase.ai/console/keys) 取得您的 key。

## Quick Example {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Core APIs {#core-apis}

| Method | Route | Description |
|--------|--------|-------------|
| `POST` | `/v1/chat/completions` | 相容 OpenAI 的聊天；可選功能取決於所選模型 |
| `POST` | `/v1/messages` | 相容 Anthropic 的 messages API |
| `POST` | `/v1/run` | 使用其模型專屬 schema 提交模型生成 |
| `GET` | `/v1/run/{id}` | 輪詢非同步生成狀態並擷取結果 |
| `GET` | `/v1/models` | 列出已啟用的邏輯模型；預設為 LLM 類型 |
| `GET` | `/v1/models/{id_or_name}` | 取得模型詳細資訊、schema、capabilities 與定價 |
| `GET` | `/v1/tasks/{task_id}/cost` | 取得任務成本與用量 |

## Additional API Groups {#additional-api-groups}

除了核心生成 APIs 之外，SandBase 也提供 Agent 生命週期管理的 APIs。請參閱 [AI API Guide](./full) 了解常見工作流程，並參閱 [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) 取得完整合約。

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | 建立並版本化已儲存的 Agent 定義 |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | 執行 Agent、傳送輸入，並串流即時事件 |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agent 掛載的版本化指令套件 |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | 遠端 HTTPS MCP tools 與其唯寫入 Bearer tokens |

Agents platform resources accept `Authorization: Bearer` or `X-API-Key` and return `{"error":{"type","code","param","message"}}` on failure.

## Pricing Model {#pricing-model}

按使用量計費。定價依模型而異，且可能獨立於本頁變更：

- **Model pricing**: 從 `model_card` 讀取所選模型目前的公式與單位
- **Token pricing**: 當該模型有定義時，可能包含 input、output、cache 或 reasoning 組成部分
- **Media and other operations**: 可能使用每次請求、持續時間、解析度或其他模型專屬單位
- **Data APIs** (search, social, scraping, e-commerce, finance): 每個組織每天可免費呼叫 100 次，並在所有符合資格的 data APIs 之間共用；之後會按次計費，不會被阻擋。在 MCP 中，符合資格的 tools 會在 `sandbase_inspect` 顯示 `pricing.free_quota`，而 `sandbase_account` 會回傳 `free_api_quota`（`daily_limit`, `used_today`, `remaining`, `resets_at`）。請參閱 [Daily free API calls](/guides/billing#daily-free-api-calls)。

先使用 `GET /v1/models` 找出目前的 model ID，再在送出請求前檢查 `GET /v1/models/{id_or_name}`。不要假設不同 providers 之間會共用定價或 cache 折扣。

當某個操作回傳 task ID 時，請檢查其記錄的成本：

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Rate Limits {#rate-limits}

LLM、image 與 free-model 請求的每分鐘限制，以及 concurrency limit，取決於組織的
account level，並由其所有 API keys 共用。請參閱 [Rate limits](/guides/rate-limiting#default-limits-by-account-level)。`429` 回應不包含 quota 或 `Retry-After` headers；請使用帶有抖動的有界
指數退避。請參閱 [Error Guide](./errors)。

---

## Further Reading {#further-reading}

- [AI API Guide](./full) — 核心工作流程、request/response 形狀，以及 curl 範例
- [Models & Pricing](./models) — 即時 model 探索、定價與 capabilities 指引
- [Error Guide](./errors) — 已文件化的 response 形狀、HTTP 處理與重試安全性
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — 可供機器讀取的 OpenAPI 3.1

## Plain-Text Versions (for AI agents) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | 精簡摘要（約 60 行） |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | 擴充的 AI 導向 API 指南 |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 可供機器讀取的規格 |
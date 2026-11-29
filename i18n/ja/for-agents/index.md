---
i18nSource: eadadb3edba4094d
title: AI が読み取れるドキュメント
description: AI エージェントが SandBase API を見つけて利用するために必要なすべて — 1ページの要約。
---

# AI向けAPI概要 {#ai-friendly-api-overview}

::: info セッション契約
Session (`ses_*`) は保存済みの Agent バージョンを1つ実行します。`POST /v1/agents/sessions` で直接作成してください。実行時インスタンスは内部的なものであり、返されることはありません。
:::

> 人間と AI agent の両方のための簡潔なリファレンスです。LLM 取り込み向けに最適化されたプレーンテキスト版については、[`llms.txt`](https://www.sandbase.ai/docs/llms.txt) を参照してください。

## SandBase とは？ {#what-is-sandbase}

SandBase は AI agent インフラストラクチャプラットフォームです。1つの API key で、有効化された Models と APIs に、言語、画像、動画、音声、検索、データ、さらに Agent ワークフロー全体にわたってアクセスできます。固定された件数に頼るのではなく、現在のカタログを確認してください。

## API ベース URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## 認証 {#authentication}

すべてのリクエストには Bearer token が必要です:

```
Authorization: Bearer sk-YOUR_KEY
```

API key は [Developer → API Keys](https://www.sandbase.ai/console/keys) で取得できます。

## クイック例 {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## コア API {#core-apis}

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI-compatible な chat。オプションの機能は選択した model に依存します |
| `POST` | `/v1/messages` | Anthropic-compatible な messages API |
| `POST` | `/v1/run` | model 固有の schema を使用して model generation を送信します |
| `GET` | `/v1/run/{id}` | 非同期 generation の status をポーリングし、結果を取得します |
| `GET` | `/v1/models` | 有効な論理 model を一覧表示します。既定は LLM type です |
| `GET` | `/v1/models/{id_or_name}` | model の詳細、schema、capabilities、pricing を取得します |
| `GET` | `/v1/tasks/{task_id}/cost` | task cost と usage を取得します |

## 追加 API グループ {#additional-api-groups}

コアの generation API に加えて、SandBase は agent ライフサイクル管理用の API を提供します。一般的なワークフローについては [AI API Guide](./full) を、完全な契約については [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) を参照してください。

| Group | Key routes | Purpose |
|-------|------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | 保存済み Agent 定義を作成し、version 管理します |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Agent を実行し、入力を送信し、ライブ event をストリームします |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agent がマウントする version 管理された instruction bundle |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | リモート HTTPS MCP tools と、それらの書き込み専用 Bearer token |

Agents platform resources は `Authorization: Bearer` または `X-API-Key` を受け付け、失敗時には `{"error":{"type","code","param","message"}}` を返します。

## 料金モデル {#pricing-model}

従量課金です。料金は model 固有であり、このページとは独立して変更される場合があります:

- **Model pricing**: 選択した model の現在の formula と units を `model_card` から読み取ります
- **Token pricing**: その model で定義されている場合、input、output、cache、reasoning の要素を含むことがあります
- **Media and other operations**: リクエスト単位、duration、resolution、またはその他の model 固有の units を使用できます
- **Data APIs** (search, social, scraping, e-commerce, finance): 各 organization には UTC day ごとに 100 回の無料 call があり、対象の data API 全体で共有されます。その後は call ごとに課金され、ブロックはされません。MCP では、対象 tools は `sandbase_inspect` に `pricing.free_quota` を表示し、`sandbase_account` は `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`) を返します。[Daily free API calls](/guides/billing#daily-free-api-calls) を参照してください。

`GET /v1/models` で現在の model ID を確認し、リクエストを送る前に `GET /v1/models/{id_or_name}` を調べてください。pricing や cache 割引が provider 間で共有されると仮定しないでください。

operation が task ID を返す場合は、記録された cost を確認してください:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Rate Limits {#rate-limits}

LLM、image、free-model リクエストの per-minute limit と concurrency limit は、organization の
account level に依存し、その organization のすべての API key で共有されます。[Rate limits](/guides/rate-limiting#default-limits-by-account-level) を参照してください。`429` response には quota や `Retry-After` header は含まれません。jitter 付きの bounded
exponential backoff を使用してください。[Error Guide](./errors) を参照してください。

---

## さらに読む {#further-reading}

- [AI API Guide](./full) — コアワークフロー、request/response の形、curl 例
- [Models & Pricing](./models) — live な model discovery、pricing、capability のガイダンス
- [Error Guide](./errors) — 文書化された response の形、HTTP handling、retry の安全性
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — machine-readable な OpenAPI 3.1

## プレーンテキスト版（AI agents 向け） {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | 簡潔な要約（約60行） |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | 拡張された AI 向け API ガイド |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 の machine-readable spec |
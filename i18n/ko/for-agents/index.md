---
i18nSource: eadadb3edba4094d
title: AI가 읽을 수 있는 문서
description: AI Agent가 SandBase API를 발견하고 사용하는 데 필요한 모든 것 — 한 페이지 요약.
---

# AI 친화적 API 개요 {#ai-friendly-api-overview}

::: info Session contract
Session (`ses_*`)은 저장된 Agent 버전 하나를 실행합니다. `POST /v1/agents/sessions`로 직접 생성하세요. 런타임 인스턴스는 내부 전용이며 절대 반환되지 않습니다.
:::

> 사람과 AI Agents 모두를 위한 간결한 참고 자료입니다. LLM 수집에 최적화된 일반 텍스트 버전은 [`llms.txt`](https://www.sandbase.ai/docs/llms.txt)를 참조하세요.

## SandBase란 무엇인가요? {#what-is-sandbase}

SandBase는 AI Agent 인프라 플랫폼입니다. 하나의 API 키로 언어, 이미지, 비디오, 오디오, 검색, 데이터 전반의 활성화된 Models 및 APIs와 Agent 워크플로에 액세스할 수 있습니다. 고정된 개수에 의존하지 말고 현재 카탈로그를 확인하세요.

## API 기본 URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## 인증 {#authentication}

모든 요청에는 Bearer token이 필요합니다:

```
Authorization: Bearer sk-YOUR_KEY
```

키는 [Developer → API Keys](https://www.sandbase.ai/console/keys)에서 받으세요.

## 빠른 예제 {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## 핵심 API {#core-apis}

| Method | Route | Description |
|--------|----------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI 호환 chat; 선택 가능한 capabilities는 선택한 model에 따라 다름 |
| `POST` | `/v1/messages` | Anthropic 호환 messages API |
| `POST` | `/v1/run` | model-specific schema를 사용하여 model generation 제출 |
| `GET` | `/v1/run/{id}` | 비동기 generation 상태를 폴링하고 결과를 가져옴 |
| `GET` | `/v1/models` | 활성화된 논리적 models 목록을 반환; 기본값은 LLM type |
| `GET` | `/v1/models/{id_or_name}` | model 세부 정보, schema, capabilities, pricing을 가져옴 |
| `GET` | `/v1/tasks/{task_id}/cost` | task 비용과 사용량을 가져옴 |

## 추가 API 그룹 {#additional-api-groups}

핵심 generation API 외에도 SandBase는 Agent lifecycle 관리용 API를 제공합니다. 일반적인 워크플로는 [AI API Guide](./full)를, 전체 계약은 [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml)을 참조하세요.

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | 저장된 Agent 정의를 생성하고 버전 관리 |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Agent를 실행하고, 입력을 보내고, 실시간 이벤트를 스트리밍 |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agents가 마운트하는 버전 관리된 instruction bundle |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | 원격 HTTPS MCP tools 및 쓰기 전용 Bearer tokens |

Agents platform 리소스는 `Authorization: Bearer` 또는 `X-API-Key`를 허용하며, 실패 시 `{"error":{"type","code","param","message"}}`를 반환합니다.

## 가격 모델 {#pricing-model}

사용한 만큼 지불합니다. 가격은 model-specific이며 이 페이지와 별개로 변경될 수 있습니다:

- **Model pricing**: 선택한 model의 현재 공식과 단위를 `model_card`에서 읽으세요
- **Token pricing**: 해당 model에 정의되어 있으면 input, output, cache 또는 reasoning 구성 요소를 포함할 수 있습니다
- **Media and other operations**: 요청당, duration, resolution 또는 기타 model-specific 단위를 사용할 수 있습니다
- **Data APIs** (search, social, scraping, e-commerce, finance): 각 organization은 UTC 하루 기준으로 eligible data APIs 전체에 공유되는 100회의 무료 호출을 받습니다. 그 이후에는 호출이 차단되지 않고 호출당 과금됩니다. MCP에서는 eligible tools가 `sandbase_inspect`에서 `pricing.free_quota`를 표시하고, `sandbase_account`는 `free_api_quota`(`daily_limit`, `used_today`, `remaining`, `resets_at`)를 반환합니다. [Daily free API calls](/guides/billing#daily-free-api-calls)를 참조하세요.

`GET /v1/models`로 현재 model ID를 확인한 뒤, 요청을 보내기 전에 `GET /v1/models/{id_or_name}`를 검사하세요. pricing 또는 cache 할인은 provider 간에 공유된다고 가정하지 마세요.

operation이 task ID를 반환하면, 기록된 비용을 확인하세요:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Rate Limits {#rate-limits}

LLM, image, free-model 요청의 분당 제한과 concurrency limit은 organization의 account level에 따라 달라지며 모든 API key에 공유됩니다. [Rate limits](/guides/rate-limiting#default-limits-by-account-level)를 참조하세요. `429` 응답에는 quota 또는 `Retry-After` header가 포함되지 않습니다. 지터가 있는 bounded exponential backoff를 사용하세요. [Error Guide](./errors)를 참조하세요.

---

## 추가 읽을거리 {#further-reading}

- [AI API Guide](./full) — 핵심 워크플로, request/response 형식, curl 예제
- [Models & Pricing](./models) — 실시간 model 탐색, pricing 및 capability 안내
- [Error Guide](./errors) — 문서화된 response 형식, HTTP 처리, 재시도 안전성
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — machine-readable OpenAPI 3.1

## 일반 텍스트 버전 (AI agents용) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | 간결한 요약(~60줄) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | 확장된 AI 지향 API 가이드 |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 machine-readable spec |
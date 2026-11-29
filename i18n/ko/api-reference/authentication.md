---
i18nSource: 1ca587f67952664e
title: API 인증
description: Bearer 토큰과 지원되는 프로토콜 호환 API 키 헤더로 SandBase API를 인증합니다.
---

# 인증 {#authentication}

SandBase는 공개 API 요청을 인증하기 위해 API 키를 사용합니다. 이 페이지에서는 지원되는 통합 방법과
키 관리 관행을 다룹니다. Console 인증과 그 내부 API는 공개 API 계약의 일부가 아닙니다.

## 인증 방법 {#authentication-methods}

표준 SandBase `/v1/*` 엔드포인트는 Bearer 토큰이 필요합니다. Anthropic Messages 및 Google Gemini 호환 작업은
자체 SDK 호환 API 키 위치도 허용합니다.

### Bearer 토큰 {#bearer-token}

`Authorization` 헤더에 키를 포함합니다:

```http
Authorization: Bearer sk-your-api-key
```

이는 OpenAI 호환 SDK에서 사용하는 표준 방식입니다.

### Anthropic Messages: x-api-key 헤더 {#anthropic-messages-x-api-key-header}

`x-api-key` 헤더에 키를 포함합니다:

```http
x-api-key: sk-your-api-key
```

이 헤더는 `POST /v1/messages`에서만 지원됩니다. 다른 공개 엔드포인트는 이를 추출하지 않으며, Chat Completions,
`/v1/run`, 리소스 API에는 Bearer 인증을 사용하세요.

### 우선순위 {#priority}

`POST /v1/messages`에 대해서만, 두 헤더가 모두 있을 경우 `x-api-key`가 우선합니다.

### Google Gemini 호환 API 키 {#google-gemini-compatible-api-keys}

Gemini GenerateContent 및 Interactions 작업은 `x-goog-api-key`, `Authorization: Bearer …`, 또는 `key` 쿼리 매개변수를
이 우선순위 순서로 허용합니다. 쿼리 문자열 자격 증명은 로그와 브라우저 기록에 남을 수 있으므로 헤더 사용을 권장합니다.
지원되는 경로는 [Google Gemini](/api-reference/gemini-generate-content) 및 [Gemini Interactions](/api-reference/gemini-interactions)를
참조하세요.

### 추출 로직 {#extraction-logic}

표준 엔드포인트는 `Authorization: Bearer <key>`만 읽습니다. Anthropic Messages 미들웨어는 먼저 `x-api-key`를 읽고,
그다음 Bearer 헤더로 대체합니다. Agents 플랫폼 리소스는 `Authorization: Bearer` 또는 `X-API-Key`를 허용합니다
(아래 참조). [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`)도 어느 쪽 헤더든 허용하며,
둘 다 있을 경우 Bearer 헤더를 사용합니다. 지원되는 자격 증명이 없으면 `401 Unauthorized`가 반환됩니다.

### Agents 플랫폼 리소스 {#agents-platform-resources}

`/v1/agents*` (`/v1/agents/sessions*` 포함), `/v1/mcp-connections*`, `/v1/secrets*`,
그리고 `/v1/skills*`는 다음 헤더 중 어느 쪽이든 키를 허용합니다:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- `Authorization: Bearer`와 `X-API-Key`가 모두 전송되면, 두 값은 같아야 합니다. 값이 다르면 `401 unauthorized`가 반환됩니다. 어느 헤더든 반복해서 보내도 401이 반환됩니다.
- `OpenAI-Beta`는 선택 사항입니다. 존재하는 경우 `agents=v1`이어야 합니다.
- 읽기 요청에는 `agents.read` 권한이 필요하고 쓰기에는 `agents.write`가 필요합니다. 표준 Console 생성 키는 둘 다 가집니다. CLI Login 키와 같은 SandBase 발급 범위 지정 키는 `403 insufficient_scope`를 반환합니다.
- `402 spending_limit_exceeded`는 키의 지출 한도 또는 조직 잔액이 소진되었음을 의미합니다.
- 실패는 아래에 표시된 평면 `{"error": "…"}` 형식이 아니라 [Agents error envelope](/api-reference/errors#agents-platform-errors)를 사용합니다.

## API 키 형식 {#api-key-format}

새로운 Console 생성 API 키는 다음 형식을 가집니다:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| 구성 요소 | 설명 |
|-----------|-------------|
| `sk-` | 표준 "secret key" 접두사 |
| `xxxx...` | 32개의 랜덤 바이트에서 생성된 64개의 16진수 문자 |

레거시 `sk-sb-...` 키는 만료되거나 폐기될 때까지 계속 사용할 수 있습니다. 클라이언트는 키의 접두사나 길이를 기준으로 자격 증명을 거부하지 말고
불투명한 문자열로 취급해야 합니다.

::: warning
클라이언트 측 코드, 공개 저장소 또는 로그에 API 키를 절대 노출하지 마세요. 비밀번호처럼 취급하세요.
:::

## API 키 생성 {#create-api-keys}

### Console을 통해 {#via-console}

1. [SandBase Console](https://www.sandbase.ai/console)에 로그인합니다
2. **Developer → API Keys**를 엽니다
3. **New key**를 클릭합니다
4. 키에 설명적인 이름을 지정합니다(예: "Production Backend", "Development")
5. 키를 즉시 복사합니다 — 다시 표시되지 않습니다

### 키 속성 {#key-properties}

| 속성 | 설명 |
|----------|-------------|
| Name | 식별을 위한 사람이 읽을 수 있는 레이블 |
| Organization | 이 키가 속한 조직 |
| Enabled | 키가 활성 상태인지 여부 |
| Spending Limit | 선택 가능한 키별 지출 상한 |
| Expires At | 선택 가능한 만료 날짜 |
| Created At | 키가 생성된 시각 |

표준 Console 생성 키는 문서화된 공개 API에 대한 조직 수준 접근을 사용합니다. CLI Login 키와 같은 SandBase 발급 자격 증명은
제한된 범위를 가질 수 있습니다. Console은 표준 키에 대해 사용자가 선택한 범위를 노출하지 않습니다.

## 키 수명 주기 {#key-lifecycle}

### 회전 {#rotation}

키를 회전하려면:

1. Console에서 새 키를 생성합니다
2. 애플리케이션이 새 키를 사용하도록 업데이트합니다
3. 새 키가 프로덕션에서 작동하는지 확인합니다
4. 이전 키를 폐기합니다

::: tip
중단 시간을 피하려면 항상 이전 키를 폐기하기 전에 새 키를 먼저 생성하세요.
:::

### 폐기 {#revocation}

폐기된 키는 새 요청을 인증할 수 없습니다. API는 다음 메시지와 함께 `401 Unauthorized`를 반환합니다:

```json
{"error":"API key has been revoked"}
```

### 만료 {#expiration}

키에는 선택적으로 만료 날짜를 설정할 수 있습니다. 만료된 키는 다음 메시지와 함께 `401 Unauthorized`를 반환합니다:

```json
{"error":"API key has expired"}
```

## 엔드포인트 인증 요구 사항 {#endpoint-authentication-requirements}

| 엔드포인트 | 인증 방법 | 설명 |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI 호환 Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents 플랫폼 리소스 |

SandBase Console은 별도의 브라우저 인증 흐름을 사용합니다. 그 내부 요청은 지원되는 공개 엔드포인트가 아니며
통합에서 사용해서는 안 됩니다.

## 조직 격리 {#organization-isolation}

API 키는 조직에 범위가 지정됩니다. 키로 인증하면:

- 조직에 속한 리소스에만 접근할 수 있습니다
- 사용량과 청구는 조직별로 추적됩니다

## 오류 응답 {#error-responses}

| HTTP Status | Message | Cause |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | 키가 제공되지 않음 |
| 401 | `invalid API key` | 데이터베이스에서 키를 찾지 못함 |
| 401 | `API key has been revoked` | 키가 비활성화됨 |
| 401 | `API key has expired` | 키가 만료일을 지남 |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | 키 수준 지출 한도에 도달함; 엔드포인트의 문서화된 오류 계약을 확인하세요 |
| 403 | `API key is not authorized for this endpoint` | 범위가 지정된 키를 해당 범위를 벗어난 엔드포인트에 사용함 |

이 메시지들은 `403` 범위 오류를 제외하고 평면 `{"error":"<message>"}` 본문으로 전달됩니다. model 및 account
엔드포인트에서는 `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`를 사용합니다;
Agents 플랫폼 리소스에서는 `code`가 `insufficient_scope`인 [Agents error envelope](/api-reference/errors#agents-platform-errors)를 사용합니다.
## 보안 모범 사례 {#security-best-practices}

### 해야 할 것 {#do}

- **키를 환경 변수에 저장하세요** — 소스 코드에 키를 하드코딩하지 마세요
- **환경별로 별도의 키를 사용하세요** — 개발, 스테이징, 프로덕션에 서로 다른 키를 사용하세요
- **만료일을 설정하세요** — 보안 정책에 맞는 교체 주기를 선택하세요
- **사용량을 모니터링하세요** — 예상치 못한 활동이 있는지 Console을 확인하세요
- **공개 API 액세스가 필요한 워크로드에만 표준 키를 사용하세요** — 범위가 지정된 CLI Login 자격 증명은 관리되는 흐름에서 유지하세요

### 하지 말 것 {#don-t}

- **키를 버전 관리에 커밋하지 마세요** — `.env`를 `.gitignore`에 추가하세요
- **관련 없는 애플리케이션 간에 하나의 키를 공유하지 마세요** — 키를 분리하면 교체와 사고 대응이 더 안전해집니다
- **클라이언트 측 코드에 키를 노출하지 마세요** — 항상 백엔드를 통해 프록시하세요
- **API 키를 로그에 남기지 마세요** — 애플리케이션 로그에서 키를 마스킹하세요

### 환경 변수 예시 {#environment-variable-example}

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

## 키별 속도 제한 {#rate-limiting-by-key}

요청 제한은 각 조직의 계정 수준에 따라 설정되며 해당 조직의 모든 API 키가 공유하므로, 키를 더 많이 만들어도 제한이 늘어나지 않습니다. API는 남은 할당량 헤더를 전송하지 않습니다.

제한 사항과 429 응답 처리에 대한 자세한 내용은 [속도 제한](/guides/rate-limiting)을 참조하세요.
---
i18nSource: 71b2b38016497f33
title: API 오류
description: HTTP 상태, 엔드포인트 계열, 문서화된 응답 형식, 재시도 안전성을 기준으로 SandBase API 오류를 처리합니다.
---

# API 오류 {#api-errors}

SandBase는 표준 HTTP 상태 코드를 사용하지만, 모든 엔드포인트에 공통인 단일 오류 본문은 없습니다. 먼저 HTTP 상태로 분기한 다음, 호출한 엔드포인트에 문서화된 응답 스키마로 파싱하세요. 모든 오류에 `code`, `param`, `message`, `request_id`가 있다고 가정하지 마세요.

## 응답 형식 {#response-shapes}

핵심 미들웨어와 일부 `/v1/*` 엔드포인트는 단순한 형식의 오류를 반환합니다.

```json
{"error":"organization rate limit exceeded"}
```

Agents 플랫폼 리소스(`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`)는 고정된 `code`가 포함된 OpenAI 스타일 객체를 반환합니다. [Agents 플랫폼 오류](#agents-platform-errors)를 참조하세요.

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

웹훅 Events API(`/events/webhooks*`)는 `{"code":<http status>,"message":"..."}`를 반환합니다. [웹훅](/api-reference/webhooks#authentication-and-errors)을 참조하세요.

OpenAI 호환 엔드포인트는 OpenAI 호환 엔벨로프를 그대로 사용합니다. `POST /v1/messages`는 Anthropic 호환 엔벨로프를 사용합니다.

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

공개 작업의 정확한 상태 코드와 스키마는 [OpenAPI 사양](/openapi.yaml)에서 확인하세요.

## HTTP 상태 처리 {#http-status-handling}

| 상태 | 일반적인 의미 | 클라이언트 조치 |
|---|---|---|
| `400` | 잘못된 입력 또는 지원되지 않는 매개변수 | 엔드포인트와 선택한 모델의 스키마에 맞게 요청을 수정하세요. |
| `401` | 자격 증명이 없거나, 유효하지 않거나, 폐기되었거나, 만료됨 | 자격 증명을 바꾸거나 교체하세요. 그대로 재시도하지 마세요. |
| `402` | 요청 비용을 지불할 수 없거나 지출 한도에 도달함 | 잔액이나 키 한도 문제를 해결한 뒤 재시도하세요. |
| `403` | 자격 증명에 권한이 없거나, 호환 엔드포인트가 지출 관련 실패를 403으로 반환함 | 엔드포인트별 엔벨로프를 확인하고 권한이 있는 키를 사용하세요. |
| `404` | 호출자가 해당 모델이나 리소스를 사용할 수 없음 | 현재 모델 ID 또는 리소스 ID를 확인하세요. |
| `409` | 리소스 상태 충돌 | 최신 상태를 읽은 뒤 재시도해도 안전한지 판단하세요. |
| `422` | 의미상 유효하지 않은 리소스 입력 | 문서화된 필드 값으로 수정하세요. |
| `429` | 조직의 분당 속도 제한 또는 동시성 제한 초과 | 반복해도 안전한 작업이면 횟수를 제한한 백오프와 지터를 적용해 재시도하세요. |
| `500`, `502`, `503`, `504` | SandBase 또는 업스트림 오류 | 반복해도 안전한 작업일 때만 재시도하세요. |

모든 엔드포인트가 이 표의 모든 상태를 문서화하지는 않습니다. 기준은 각 작업의 OpenAPI 응답 정의입니다.

## 인증 오류 {#authentication-errors}

문서화된 인증 메시지는 다음과 같습니다.

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

범위가 제한된 키를 범위 밖에서 사용하면 대신 중첩된 본문과 함께 `403`이 반환됩니다: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents 플랫폼 리소스는 자체 엔벨로프에 같은 `code`를 담아 반환합니다.

표준 엔드포인트에는 `Authorization: Bearer $SANDBASE_API_KEY`를 사용하세요. `POST /v1/messages`는 `x-api-key`도 허용합니다. 프로토콜 호환 Google 엔드포인트는 각자 지원하는 키 헤더를 문서에 명시합니다.

폐기된 키는 다시 활성화할 수 없습니다. 대체 키를 만들고, 키를 사용하는 애플리케이션을 업데이트하고, 동작을 확인한 다음, 이전 키에 대한 남은 참조를 모두 제거하세요.

## 속도 제한 {#rate-limits}

`organization rate limit exceeded`(`429`)는 조직이 LLM 분당 속도 제한에 도달했다는 뜻이며, 이 한도는 조직의 모든 API 키가 공유합니다. 기본값은 계정 등급에 따라 다르며, SandBase가 조직에 별도로 설정한 한도가 있으면 그 값이 기본값을 대신합니다. 이미지 요청과 무료 모델(`:free`) 요청에는 별도의 분당 한도가 있습니다. 이 경우 `429` 메시지는 `Image rate limit reached` 또는 `Free model rate limit reached`로 시작하며, 해당 한도와 한도를 올리는 충전 조건을 알려 줍니다. 프로토콜 호환 엔드포인트는 이 오류를 자체 엔벨로프로 반환합니다. 구체적인 수치는 [속도 제한](/guides/rate-limiting#default-limits-by-account-level)을 참조하세요.

응답에 `Retry-After`가 있으면 그 값을 따르세요. 없으면 횟수를 제한한 지수 백오프에 지터를 더해 사용하세요. 요청을 고르게 분산하는 방법은 [속도 제한](/guides/rate-limiting)을 참조하세요.

작업 제출에는 두 가지 검사가 추가로 적용됩니다. `organization concurrency limit exceeded`(`429`)는 조직에서 계정 등급이 허용하는 최대 개수의 작업이 이미 진행 중이라는 뜻이며, 실행 중인 작업이 끝나면 해소됩니다. Bronze와 Silver에서는 `POST /v1/run` 및 `/v1/api/*`의 모든 모델 유형과 다른 엔드포인트의 동영상 제출에 적용됩니다. Gold와 Platinum에서는 동영상 작업만 집계됩니다. `insufficient credit for estimated video cost`(`402`)는 예상 비용이 잔액과 신용 한도를 합한 금액보다 크다는 뜻입니다. 충전한 뒤 재시도하세요. [동시 실행 제한](/guides/concurrency-limits)을 참조하세요.

## 재시도 안전성 {#retry-safety}

다음 순서로 판단하세요.

1. 작업이 이미 외부에서 확인할 수 있는 결과를 만들었는지 확인합니다.
2. `400`, `401`, `402`, `403`, `404`, `422` 요청은 수정하지 않은 채 재시도하지 않습니다.
3. `409`는 현재 리소스 상태를 읽은 뒤 재시도합니다.
4. `429`와 일시적인 `5xx` 응답은 적은 횟수로 제한해 재시도합니다.
5. 생성, 트리거, 업로드, 외부 작업 요청을 반복하기 전에 작업이 멱등인지, 또는 애플리케이션이 중복을 정리할 수 있는지 확인합니다.

적절한 지연 시간은 다음과 같습니다.

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

## Agents 플랫폼 오류 {#agents-platform-errors}

Agents, Sessions, Skills, MCP 연결, Secrets는 하나의 엔벨로프를 반환합니다. 대부분의 코드에서 `message`는 민감한 정보가 없는 고정 문장입니다. `invalid_request`에는 어떤 입력 형식이나 옵션이 지원되지 않는지 같은 짧은 설명이 포함될 수 있습니다. `message`가 아니라 `code`로 분기하세요.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type`은 401이면 `authentication_error`, 5xx이면 `server_error`, 그 밖에는 `invalid_request_error`입니다.

| HTTP | `code` | 의미 | 조치 |
|---|---|---|---|
| 400 | `invalid_request` | 형식이 잘못되었거나 알 수 없는 필드, 검증 실패, 지원되지 않는 옵션 | 요청을 수정하세요. 그대로 재시도하지 마세요 |
| 400 | `skill_not_found` | 참조한 Skill 또는 버전을 사용할 수 없음 | Agent의 `skills`를 수정하세요 |
| 401 | `unauthorized` | API 키 헤더가 없거나, 유효하지 않거나, 서로 충돌함 | `Authorization` / `X-API-Key`를 확인하세요 |
| 402 | `spending_limit_exceeded` | 키 지출 한도 또는 조직 잔액이 소진됨 | 크레딧을 충전하거나 한도를 높이세요 |
| 403 | `insufficient_scope` | 범위가 제한된 키라서 Agents 리소스를 사용할 수 없음 | Console에서 생성한 표준 키를 사용하세요 |
| 403 | `org_disabled` | 조직에 Agents 실행 권한이 없음 | [Discord](https://discord.com/invite/4hXv2f5Q9f)에서 지원팀에 문의하세요 |
| 404 | `not_found` | 조직에 해당 리소스가 없음 | ID를 확인하세요 |
| 409 | `conflict` | 오래된 `row_version`, 변경을 허용하지 않는 상태, 또는 다른 본문으로 재사용한 `Idempotency-Key` | 리소스를 다시 읽은 뒤 판단하세요 |
| 409 | `session_input_pending` | 이전 입력이 아직 전달 중임 | 기다리세요. 새 키로 다시 보내지 마세요 |
| 409 | `session_input_expired` | 입력 접수가 만료됨 | 다시 보내기 전에 기록을 확인하세요 |
| 409 | `session_environment_unavailable` | 실행 환경을 사용할 수 없음 | 기다리거나 새 Session을 생성하세요 |
| 413 | `request_too_large` | 요청 본문 또는 이를 바탕으로 고정된 Session 구성이 크기 제한을 초과함 | 더 작은 본문을 보내세요. 그대로 재시도하지 마세요 |
| 429 | `quota_exceeded` | Agents 할당량 초과 | 나중에 재시도하세요 |
| 502 | `executor_rejected`, `executor_contract_error` | 실행 계층이 요청을 거부했거나 예상하지 못한 응답을 반환함 | Agent 구성을 확인한 뒤 재시도하세요 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 의존 서비스를 일시적으로 사용할 수 없음 | 같은 `Idempotency-Key`로 백오프를 적용해 재시도하세요 |

`skill_runtime_incompatible`이 나타날 수도 있으며, 이 코드는 `internal error` 메시지와 함께 503으로 반환됩니다.

## 스트리밍 실패 {#streaming-failures}

스트림이 시작된 뒤에는 오류가 새 HTTP 응답이 아니라 해당 프로토콜의 스트림 형식으로 전달될 수 있습니다. 스트림을 불완전한 것으로 처리하고, 애플리케이션에 필요한 부분 출력은 보관하고, 요청을 다시 생성해도 안전할 때만 재시도하세요. 모든 제공업체가 같은 종료 이벤트나 종료 이유(finish reason)를 보낸다고 가정하지 마세요.

## 운영 디버깅 {#operational-debugging}

엔드포인트, HTTP 상태, 선택한 모델 또는 리소스 ID, 타임스탬프, 서버가 반환한 요청 식별자 중 기록해도 안전한 값을 기록하세요. 인증 헤더, API 키, 자격 증명 값, 민감한 프롬프트 내용은 절대 로그에 남기지 마세요.

조직의 요청 기록은 [Developer → Activities](https://www.sandbase.ai/console/activities)에서 확인할 수 있습니다. 계속되는 실패를 보고할 때는 민감한 정보를 제거한 요청 메타데이터와 문제를 재현할 수 있는 최소한의 요청을 포함하세요.

## 함께 보기 {#see-also}

- [인증](/api-reference/authentication)
- [오류 및 재시도](/guides/error-handling)
- [속도 제한](/guides/rate-limiting)
- [AI가 읽을 수 있는 오류 가이드](/for-agents/errors)

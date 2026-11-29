---
i18nSource: 71b2b38016497f33
title: API 오류
description: HTTP 상태, 엔드포인트 계열, 문서화된 응답 형식, 재시도 안전성에 따라 SandBase API 오류를 처리합니다.
---

# API 오류 {#api-errors}

SandBase는 표준 HTTP 상태 코드를 사용하지만, 하나의 범용 오류 본문을 노출하지는 않습니다. 먼저 HTTP 상태로 분기한 다음, 호출한 엔드포인트에 대해 문서화된 응답 스키마를 파싱하세요. 모든 오류에 `code`, `param`, `message`, 또는 `request_id`가 있어야 한다고 가정하지 마세요.

## 응답 형태 {#response-shapes}

핵심 미들웨어와 여러 `/v1/*` 엔드포인트는 평면 오류를 반환합니다:

```json
{"error":"organization rate limit exceeded"}
```

Agents 플랫폼 리소스(`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`)는 안정적인 `code`를 가진 OpenAI 스타일 객체를 반환합니다. [Agents 플랫폼 오류](#agents-platform-errors)를 참조하세요:

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

웹훅 Events API(`/events/webhooks*`)는 `{"code":<http status>,"message":"..."}`를 반환합니다. [웹훅](/api-reference/webhooks#authentication-and-errors)을 참조하세요.

OpenAI 호환 엔드포인트는 OpenAI 호환 래퍼를 유지합니다. `POST /v1/messages`는 Anthropic 호환 래퍼를 유지합니다:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

공개 작업의 정확한 상태 코드와 스키마는 [OpenAPI 사양](/openapi.yaml)을 사용하세요.

## HTTP 상태 처리 {#http-status-handling}

| 상태 | 일반적인 의미 | 클라이언트 작업 |
|---|---|---|
| `400` | 잘못된 입력 또는 지원되지 않는 매개변수 | 엔드포인트와 선택한 모델 스키마를 사용해 요청을 수정하세요. |
| `401` | 자격 증명이 없거나, 잘못되었거나, 취소되었거나, 만료됨 | 자격 증명을 교체하거나 회전하세요. 변경하지 말고 다시 시도하지 마세요. |
| `402` | 요청을 결제할 수 없거나 지출 한도에 도달함 | 다시 시도하기 전에 잔액 또는 키 한도를 해소하세요. |
| `403` | 자격 증명에 권한이 없거나, 호환성 엔드포인트가 지출 실패를 403에 매핑함 | 엔드포인트별 래퍼를 확인하고 권한 있는 키를 사용하세요. |
| `404` | 호출자에게 모델 또는 리소스를 사용할 수 없음 | 현재 model ID 또는 resource ID를 확인하세요. |
| `409` | 리소스 상태 충돌 | 다시 시도할지 안전한지 결정하기 전에 최신 상태를 읽으세요. |
| `422` | 의미상 유효하지 않은 리소스 입력 | 문서화된 필드 값을 수정하세요. |
| `429` | 조직의 분당 요청 한도 또는 동시성 한도 | 작업을 반복해도 안전한 경우, 제한된 지수 백오프와 지터를 사용해 다시 시도하세요. |
| `500`, `502`, `503`, `504` | SandBase 또는 상위 계층 실패 | 작업을 반복해도 안전한 경우에만 다시 시도하세요. |

이 표의 모든 상태를 모든 엔드포인트가 문서화하는 것은 아닙니다. 작업의 OpenAPI 응답 맵이 기준입니다.

## 인증 오류 {#authentication-errors}

문서화된 인증 메시지는 다음을 포함합니다:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

범위를 벗어난 범위 제한 키는 대신 중첩 본문과 함께 `403`을 반환합니다: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents 플랫폼 리소스는 자체 래퍼에서 동일한 `code`를 반환합니다.

표준 엔드포인트에는 `Authorization: Bearer $SANDBASE_API_KEY`를 사용하세요. `POST /v1/messages`는 `x-api-key`도 허용합니다. 프로토콜 호환 Google 엔드포인트는 지원되는 자체 키 헤더를 문서화합니다.

취소된 키는 다시 활성화할 수 없습니다. 대체 키를 만들고, 이를 사용하는 애플리케이션을 업데이트하고, 검증한 다음, 기존 키에 대한 남아 있는 모든 참조를 제거하세요.

## 속도 제한 {#rate-limits}

`organization rate limit exceeded` (`429`)는 조직이 모든 API 키가 공유하는 LLM 요청-분당 한도에 도달했음을 의미합니다. 기본값은 계정 수준에 따라 다르며, SandBase가 조직에 설정한 한도가 있으면 그것이 대체됩니다. 이미지 및 무료 모델(`:free`) 요청에는 자체 분당 한도가 있으며, 해당 `429` 메시지는 `Image rate limit reached` 또는 `Free model rate limit reached`로 시작하고 한도와 이를 높이는 충전 옵션을 명시합니다. 프로토콜 호환 엔드포인트는 이러한 오류를 자체 래퍼로 반환합니다. 숫자는 [속도 제한](/guides/rate-limiting#default-limits-by-account-level)을 참조하세요.

응답에 `Retry-After`가 포함되면 이를 따르세요. 그렇지 않으면 지터를 포함한 제한된 지수 백오프를 사용하세요. 요청 완화 패턴은 [속도 제한](/guides/rate-limiting)을 참조하세요.

작업 제출에는 두 가지 추가 검사가 있습니다. `organization concurrency limit exceeded` (`429`)는 조직에 이미 계정 수준이 허용하는 만큼의 작업이 진행 중임을 의미합니다. 실행 중인 작업이 끝나면 해제됩니다. Bronze와 Silver에서는 `POST /v1/run` 및 `/v1/api/*`의 모든 model type과 다른 엔드포인트의 video 제출에 적용됩니다. Gold와 Platinum에서는 video 작업만 집계됩니다. `insufficient credit for estimated video cost` (`402`)는 예상 비용이 잔액과 credit line을 합한 금액보다 크다는 뜻입니다. 다시 시도하기 전에 충전하세요. [동시성 제한](/guides/concurrency-limits)을 참조하세요.

## 재시도 안전성 {#retry-safety}

다음 판단 순서를 사용하세요:

1. 작업이 이미 외부에서 보이는 효과를 생성했는지 확인하세요.
2. 변경되지 않은 `400`, `401`, `402`, `403`, `404`, 또는 `422` 요청은 다시 시도하지 마세요.
3. `409`의 경우, 다시 시도하기 전에 현재 리소스 상태를 읽으세요.
4. `429` 및 일시적인 `5xx` 응답은 작고 제한된 횟수만 다시 시도하세요.
5. create, trigger, upload, 또는 external-action 요청을 반복하기 전에, 작업이 idempotent인지 또는 애플리케이션이 중복을 조정할 수 있는지 확인하세요.

적절한 지연 시간은 다음과 같습니다:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Agents 플랫폼 오류 {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, 그리고 Secrets는 하나의 envelope를 반환합니다. 대부분의 코드에서 `message`는 고정된 안전한 문장입니다. `invalid_request`는 어떤 입력 형태나 옵션이 지원되지 않는지와 같은 간단한 설명을 포함할 수 있습니다. `message`가 아니라 `code`를 기준으로 분기하세요.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type`은 401의 경우 `authentication_error`, 5xx의 경우 `server_error`, 그 외에는 `invalid_request_error`입니다.

| HTTP | `code` | 의미 | 조치 |
|---|---|---|---|
| 400 | `invalid_request` | 형식이 잘못되었거나 알 수 없는 필드, 검증 실패, 또는 지원되지 않는 옵션 | 요청을 수정하세요; 변경 없이 다시 시도하지 마세요 |
| 400 | `skill_not_found` | 참조된 Skill 또는 버전을 사용할 수 없음 | Agent의 `skills`를 수정하세요 |
| 401 | `unauthorized` | `Authorization` API 키 헤더 또는 `X-API-Key`가 없거나, 유효하지 않거나, 서로 충돌함 | `Authorization` / `X-API-Key`를 확인하세요 |
| 402 | `spending_limit_exceeded` | 키 지출 한도 또는 조직 잔액이 소진됨 | 크레딧을 추가하거나 한도를 높이세요 |
| 403 | `insufficient_scope` | 키에 scope가 설정되어 있어 Agents 리소스를 사용할 수 없음 | Console에서 생성한 표준 키를 사용하세요 |
| 403 | `org_disabled` | 조직이 Agents를 실행할 수 없음 | 지원팀에 문의하세요 |
| 404 | `not_found` | 해당 리소스가 조직에 존재하지 않음 | ID를 확인하세요 |
| 409 | `conflict` | 오래된 `row_version`, 변경을 허용하지 않는 상태, 또는 다른 body와 함께 재사용된 `Idempotency-Key` | 리소스를 다시 읽은 다음 결정하세요 |
| 409 | `session_input_pending` | 이전 입력이 아직 전달 중임 | 기다리세요; 새 키로 다시 보내지 마세요 |
| 409 | `session_input_expired` | 입력 수락이 만료됨 | 다시 보내기 전에 기록을 확인하세요 |
| 409 | `session_environment_unavailable` | 실행 환경을 사용할 수 없음 | 기다리거나 새 Session을 생성하세요 |
| 413 | `request_too_large` | 요청 본문 또는 그로부터 고정된 Session configuration이 크기 제한을 초과함 | 더 작은 body를 보내세요; 변경 없이 다시 시도하지 마세요 |
| 429 | `quota_exceeded` | Agents 할당량 초과 | 나중에 다시 시도하세요 |
| 502 | `executor_rejected`, `executor_contract_error` | 실행 계층이 요청을 거부했거나 예상과 다르게 응답함 | Agent 구성을 확인한 다음 다시 시도하세요 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 종속성이 일시적으로 사용할 수 없음 | 같은 `Idempotency-Key`로 지수 백오프를 적용해 다시 시도하세요 |

`skill_runtime_incompatible`도 나타날 수 있습니다. 이는 `internal error` 메시지와 함께 503으로 반환됩니다.

## 스트리밍 실패 {#streaming-failures}

스트림이 시작된 후에는 새 HTTP 응답 대신 해당 프로토콜의 스트림 형식으로 오류가 도착할 수 있습니다. 스트림을 불완전한 것으로 처리하고, 애플리케이션에 필요한 부분 출력은 유지하며, 요청을 다시 생성해도 안전한 경우에만 다시 시도하세요. 모든 provider가 동일한 종료 이벤트나 finish reason을 내보낸다고 가정하지 마세요.

## 운영 디버깅 {#operational-debugging}

엔드포인트, HTTP status, 선택한 model 또는 resource ID, timestamp, 그리고 서버가 반환한 안전한 request identifier를 기록하세요. authorization header, API key, credential value, 또는 민감한 prompt content는 절대 로그에 남기지 마세요.

조직 요청 기록을 검사하려면 [Developer → Activities](https://www.sandbase.ai/console/activities)를 사용하세요. 지속적인 실패를 보고할 때는 익명화된 request metadata와 가장 작은 재현 요청을 포함하세요.

## 또한 참조 {#see-also}

- [인증](/api-reference/authentication)
- [오류 및 재시도](/guides/error-handling)
- [rate limit](/guides/rate-limiting)
- [AI가 읽을 수 있는 오류 안내서](/for-agents/errors)
---
i18nSource: 5a1c3cd4c6fe37bc
title: AI가 읽을 수 있는 오류 가이드
description: 엔드포인트 계열, HTTP 상태 코드, 재시도 안전성, 문서화된 응답 형식별로 SandBase API 오류를 처리합니다.
---

# AI 클라이언트의 오류 처리 {#error-handling-for-ai-clients}

SandBase는 하나의 보편적인 오류 스키마를 노출하지 않습니다. 먼저 HTTP 상태로 분기한 다음, 해당 엔드포인트 계열에 대해 문서화된 응답 형태를 파싱하세요.
모든 응답에 `code`, `param`, `request_id` 또는 특정 메시지 문자열이 포함된다고 가정하지 마세요.

## 공용 응답 형태 {#public-response-shapes}

핵심 `/v1/*` 미들웨어와 여러 모델 또는 리소스 엔드포인트는 평면 오류를 반환합니다:

```json
{"error":"organization rate limit exceeded"}
```

Agents 플랫폼 리소스(`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`)는 안정적인 `code`를 가진 OpenAI 스타일 객체를 반환합니다. [Agents platform errors](#agents-platform-errors)를 참조하세요:

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI 호환 게이트웨이는 OpenAI 호환 엔벨로프를 유지합니다. `POST /v1/messages`는
Anthropic 호환 엔벨로프를 유지합니다:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP 상태 처리 {#http-status-handling}

| Status | 의미 | Client action |
|---|---|---|
| `400` | 잘못된 입력 또는 지원되지 않는 매개변수 | 선택한 엔드포인트와 모델 스키마를 사용해 요청을 수정하세요. |
| `401` | 자격 증명이 없거나, 잘못되었거나, 폐기되었거나, 만료됨 | 자격 증명을 교체하거나 회전하세요. 변경 없이 다시 시도하지 마세요. |
| `402` | 요청에 대한 결제가 불가능하거나 지출 한도에 도달함 | 다시 시도하기 전에 결제 또는 키 제한을 해결하세요. |
| `403` | 자격 증명에 권한이 없거나, 호환성 표면이 지출 실패를 403에 매핑함 | 문서화된 엔벨로프를 확인하고 승인된 키를 사용하세요. |
| `404` | 모델 또는 리소스를 찾을 수 없음 | 현재 모델 이름 또는 리소스 ID를 확인하세요. |
| `409` | 리소스 상태 충돌 | 재시도가 안전한지 결정하기 전에 최신 리소스 상태를 읽으세요. |
| `429` | 조직별 분당 요청 제한 또는 동시성 제한 | 제한된 지수 백오프와 지터를 사용해 다시 시도하세요. |
| `500`, `502`, `503`, `504` | SandBase 또는 상위 계층의 일시적 실패 | 작업을 안전하게 반복할 수 있을 때만 다시 시도하세요. |

## 인증 및 rate-limit 메시지 {#authentication-and-rate-limit-messages}

문서화된 인증 메시지는 다음과 같습니다:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

범위를 벗어난 범위 지정 키를 사용하면 대신 중첩된 본문과 함께 `403`이 반환됩니다: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents 플랫폼 리소스는 자체 엔벨로프에서 동일한 `code`를 반환합니다.

LLM rate-limit 메시지는 `organization rate limit exceeded`입니다(조직의 분당 요청 제한이며,
해당 조직의 모든 API 키가 공유합니다). 이미지 및 무료 모델(`:free`) 제한은 제한 이름과
이를 상향하는 충전 항목을 명시한 메시지를 반환합니다. 현재 `429` 응답에는 `Retry-After` 또는 `X-RateLimit-*` 헤더가 포함되지 않습니다. 기본값은 계정 수준에 따라 다릅니다. [Rate limits](/guides/rate-limiting#default-limits-by-account-level) 및
[Concurrency limits](/guides/concurrency-limits#default-limits)를 참조하세요.

## 모델 및 리소스 조회 {#model-and-resource-lookup}

활성화된 모델 ID를 찾으려면 `GET /v1/models`를 사용하고, 실행 전에 모델을 검사하려면
`GET /v1/models/{id_or_name}`를 사용하세요. 리소스 ID는 불투명한 값으로 취급하고 관련 목록 또는 get 작업으로 검증하세요. ID 접두사에서 다른 polling URL을 구성하지 마세요.

## 재시도 알고리즘 {#retry-algorithm}

지터가 있는 제한된 지수 백오프를 사용하세요:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

다음 규칙을 적용하세요:

- 클라이언트가 계산한 지연 후 `429`를 재시도하세요;
- 일시적인 `5xx` 응답은 제한된 소수의 횟수만 재시도하세요;
- 변경되지 않은 `400`, `401`, `402`, `403`, 또는 `404` 요청은 재시도하지 마세요;
- create, trigger, 또는 external-action 요청을 반복하기 전에 멱등성을 확인하세요;
- 스트림이 실패하면 부분 출력을 유지하고 계속할지 다시 시작할지 안전한지 결정하세요;
- 최종 HTTP 상태와 정제된 엔드포인트별 오류를 호출자에게 표시하세요.

## Agents 플랫폼 오류 {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, 그리고 Secrets는 하나의 엔벨로프를 반환합니다. 대부분의 코드에서 `message`는 고정된 안전한 문장입니다. `invalid_request`는 어떤 입력 형식이나 옵션이 지원되지 않는지와 같은 짧은 설명을 포함할 수 있습니다. `message`가 아니라 `code`로 분기하세요.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type`은 401의 경우 `authentication_error`, 5xx의 경우 `server_error`, 그 외의 경우 `invalid_request_error`입니다.

| HTTP | `code` | 의미 | 조치 |
|---|---|---|---|
| 400 | `invalid_request` | 필드 형식 오류 또는 알 수 없는 필드, 검증 실패, 또는 지원되지 않는 옵션 | 요청을 수정하세요. 변경 없이 다시 시도하지 마세요 |
| 400 | `skill_not_found` | 참조된 Skill 또는 버전을 사용할 수 없음 | Agent의 `skills`를 수정하세요 |
| 401 | `unauthorized` | API key 헤더가 없거나, 잘못되었거나, 충돌함 | `Authorization` / `X-API-Key`를 확인하세요 |
| 402 | `spending_limit_exceeded` | 키 지출 한도 또는 조직 잔액 소진 | 크레딧을 추가하거나 한도를 높이세요 |
| 403 | `insufficient_scope` | 키가 범위 지정되어 있으며 Agents 리소스를 사용할 수 없음 | 표준 Console 생성 키를 사용하세요 |
| 403 | `org_disabled` | 조직이 Agents를 실행할 수 없음 | 지원팀에 문의하세요 |
| 404 | `not_found` | 해당 리소스가 조직에 존재하지 않음 | ID를 확인하세요 |
| 409 | `conflict` | 오래된 `row_version`, 변경을 허용하지 않는 상태, 또는 다른 본문과 함께 재사용된 `Idempotency-Key` | 리소스를 다시 읽은 다음 결정하세요 |
| 409 | `session_input_pending` | 이전 입력이 아직 전달 중임 | 기다리세요. 새 키로 다시 보내지 마세요 |
| 409 | `session_input_expired` | 입력 수락이 만료됨 | 다시 보내기 전에 기록을 검토하세요 |
| 409 | `session_environment_unavailable` | 실행 환경을 사용할 수 없음 | 기다리거나 새 Session을 생성하세요 |
| 413 | `request_too_large` | 요청 본문 또는 그로부터 고정된 Session 설정이 크기 제한을 초과함 | 더 작은 본문을 보내세요. 변경 없이 다시 시도하지 마세요 |
| 429 | `quota_exceeded` | Agents quota 초과 | 나중에 다시 시도하세요 |
| 502 | `executor_rejected`, `executor_contract_error` | 실행 계층이 요청을 거부했거나 예상치 않게 응답함 | Agent 구성을 확인한 다음 다시 시도하세요 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 종속 서비스가 일시적으로 사용 불가 | backoff와 동일한 `Idempotency-Key`를 사용해 다시 시도하세요 |

`skill_runtime_incompatible`도 나타날 수 있으며, 이는 `internal error` 메시지와 함께 503으로 반환됩니다.

## 스트리밍 실패 {#streaming-failures}

스트리밍 응답이 시작된 후에는, 실패가 새 HTTP 상태가 아니라 프로토콜의 stream 형식으로 도착할 수 있습니다.
스트림을 불완전한 것으로 처리하고, 닫고, 애플리케이션에 필요한 부분 콘텐츠를 유지한 다음,
요청을 안전하게 반복할 수 있을 때만 다시 시도하세요.

## See also {#see-also}

- [Error Codes](/api-reference/errors) — 공용 응답 형식과 일반적인 HTTP 상태
- [Rate limits](/guides/rate-limiting) — 429 처리 및 요청 스무딩
- [Errors and retries](/guides/error-handling) — 구현 패턴
- [Authentication](/api-reference/authentication) — 지원되는 자격 증명 및 키 수명주기
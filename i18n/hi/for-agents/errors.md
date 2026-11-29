---
i18nSource: 5a1c3cd4c6fe37bc
title: AI-पठनीय त्रुटि मार्गदर्शिका
description: SandBase API त्रुटियों को endpoint family, HTTP status, retry safety, और documented response shape के आधार पर संभालें।
---

# AI क्लाइंट्स के लिए त्रुटि प्रबंधन {#error-handling-for-ai-clients}

SandBase एक सार्वभौमिक त्रुटि schema उजागर नहीं करता। पहले HTTP status पर branch करें, फिर endpoint family के लिए दस्तावेज़ित response shape को parse करें। यह न मानें कि हर response में `code`, `param`, `request_id`, या कोई विशिष्ट message string होती है।

## सार्वजनिक response shapes {#public-response-shapes}

Core `/v1/*` middleware और कई model या resource endpoints एक flat error लौटाते हैं:

```json
{"error":"organization rate limit exceeded"}
```

Agents platform resources (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) एक OpenAI-style object लौटाते हैं जिसमें एक stable `code` होता है। देखें [Agents platform errors](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI-compatible gateways एक OpenAI-compatible envelope बनाए रखते हैं। `POST /v1/messages` Anthropic-compatible envelope बनाए रखता है:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP status handling {#http-status-handling}

| Status | Meaning | Client action |
|---|---|---|
| `400` | अमान्य input या असमर्थित parameter | चयनित endpoint और model schema का उपयोग करके request को ठीक करें। |
| `401` | credential अनुपस्थित, अमान्य, revoked, या expired है | credential को बदलें या rotate करें; बिना बदलाव के retry न करें। |
| `402` | request को fund नहीं किया जा सकता या spending limit पहुँच गई | retry करने से पहले billing या key limits हल करें। |
| `403` | credential के पास अनुमति नहीं है, या compatibility surface किसी spending failure को 403 पर map करती है | दस्तावेज़ित envelope की जाँच करें और एक authorized key का उपयोग करें। |
| `404` | model या resource नहीं मिला | वर्तमान model name या resource ID सत्यापित करें। |
| `409` | resource state conflict | retry सुरक्षित है या नहीं, यह तय करने से पहले नवीनतम resource state पढ़ें। |
| `429` | organization per-minute request limit या concurrency limit | bounded exponential backoff और jitter के साथ retry करें। |
| `500`, `502`, `503`, `504` | SandBase या upstream transient failure | केवल तभी retry करें जब operation को दोहराना सुरक्षित हो। |

## Authentication और rate-limit messages {#authentication-and-rate-limit-messages}

दस्तावेज़ित authentication messages में शामिल हैं:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

अपने scope के बाहर उपयोग किया गया scoped key इसके बजाय nested body के साथ `403` लौटाता है: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents platform resources अपने स्वयं के envelope में वही `code` लौटाते हैं।

LLM rate-limit message है `organization rate limit exceeded` (organization की requests-per-minute limit, जो उसके सभी API keys द्वारा साझा की जाती है)। Image और free-model (`:free`) limits एक ऐसा message लौटाते हैं जो limit और उसे बढ़ाने वाले top-up का नाम बताता है। `429` response में वर्तमान में `Retry-After` या `X-RateLimit-*` headers शामिल नहीं होते। Defaults account level पर निर्भर करते हैं; देखें [Rate limits](/guides/rate-limiting#default-limits-by-account-level) और
[Concurrency limits](/guides/concurrency-limits#default-limits)।

## Model और resource lookup {#model-and-resource-lookup}

Enabled model IDs खोजने के लिए `GET /v1/models` का उपयोग करें और execution से पहले किसी model की जाँच करने के लिए `GET /v1/models/{id_or_name}` का उपयोग करें। किसी resource ID को opaque मानें और संबंधित list या get operation से उसे सत्यापित करें। किसी ID prefix से अलग polling URL न बनाएँ।

## Retry algorithm {#retry-algorithm}

Bounded exponential backoff with jitter का उपयोग करें:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

इन नियमों को लागू करें:

- `429` को client-computed delay के बाद retry करें;
- transient `5xx` responses को केवल थोड़ी, bounded संख्या में retry करें;
- किसी अपरिवर्तित `400`, `401`, `402`, `403`, या `404` request को retry न करें;
- किसी भी create, trigger, या external-action request को दोहराने से पहले idempotency जाँचें;
- stream विफल होने पर partial output बनाए रखें और तय करें कि जारी रखना या पुनः आरंभ करना सुरक्षित है या नहीं;
- अंतिम HTTP status और sanitized endpoint-specific error को caller तक पहुँचाएँ।

## Agents platform errors {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, और Secrets एक ही envelope लौटाते हैं। अधिकांश codes के लिए, `message` एक fixed, सुरक्षित वाक्य होता है; `invalid_request` एक संक्षिप्त explanation दे सकता है, जैसे कौन-सा input shape या option समर्थित नहीं है। `message` पर नहीं, `code` पर branch करें।

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` 401 के लिए `authentication_error` है, 5xx के लिए `server_error` है, और अन्यथा `invalid_request_error` है।

| HTTP | `code` | Meaning | What to do |
|---|---|---|---|
| 400 | `invalid_request` | Malformed या unknown fields, validation विफल, या असमर्थित option | request को ठीक करें; बिना बदलाव के retry न करें |
| 400 | `skill_not_found` | संदर्भित Skill या version उपलब्ध नहीं है | Agent's `skills` को ठीक करें |
| 401 | `unauthorized` | Missing, invalid, या conflicting API key headers | `Authorization` / `X-API-Key` जाँचें |
| 402 | `spending_limit_exceeded` | Key spending limit या organization balance समाप्त | credits जोड़ें या limit बढ़ाएँ |
| 403 | `insufficient_scope` | key scoped है और Agents resources का उपयोग नहीं कर सकती | standard Console-created key का उपयोग करें |
| 403 | `org_disabled` | organization को Agents चलाने की अनुमति नहीं है | support से संपर्क करें |
| 404 | `not_found` | resource आपकी organization में मौजूद नहीं है | ID जाँचें |
| 409 | `conflict` | पुराना `row_version`, ऐसी state जो बदलाव की अनुमति नहीं देती, या अलग body के साथ पुन: उपयोग किया गया `Idempotency-Key` | resource को फिर से पढ़ें, फिर निर्णय लें |
| 409 | `session_input_pending` | पहले का input अभी भी deliver हो रहा है | प्रतीक्षा करें; नए key के साथ पुनः न भेजें |
| 409 | `session_input_expired` | input admission समाप्त हो गया | फिर से भेजने से पहले history जाँचें |
| 409 | `session_environment_unavailable` | execution environment उपलब्ध नहीं है | प्रतीक्षा करें या नया Session बनाएँ |
| 413 | `request_too_large` | request body, या उससे frozen Session configuration, size limit से अधिक है | छोटा body भेजें; बिना बदलाव के retry न करें |
| 429 | `quota_exceeded` | Agents quota पार हो गई | बाद में retry करें |
| 502 | `executor_rejected`, `executor_contract_error` | execution layer ने request को अस्वीकार किया या अप्रत्याशित रूप से उत्तर दिया | Agent configuration जाँचें, फिर retry करें |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | कोई dependency अस्थायी रूप से उपलब्ध नहीं है | backoff और समान `Idempotency-Key` के साथ retry करें |

`skill_runtime_incompatible` भी दिखाई दे सकता है; इसे `internal error` message के साथ 503 के रूप में लौटाया जाता है।

## Streaming failures {#streaming-failures}

Streaming response शुरू होने के बाद, failure नए HTTP status के बजाय protocol के stream format में आ सकता है। stream को incomplete मानें, उसे बंद करें, application के लिए आवश्यक कोई भी partial content बनाए रखें, और केवल तभी retry करें जब request को दोहराना सुरक्षित हो।

## यह भी देखें {#see-also}

- [Error Codes](/api-reference/errors) — सार्वजनिक response formats और सामान्य HTTP statuses
- [Rate limits](/guides/rate-limiting) — 429 handling और request smoothing
- [Errors and retries](/guides/error-handling) — implementation patterns
- [Authentication](/api-reference/authentication) — समर्थित credentials और key lifecycle
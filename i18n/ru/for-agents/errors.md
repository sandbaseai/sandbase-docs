---
i18nSource: 5a1c3cd4c6fe37bc
title: Руководство по ошибкам, понятное для ИИ
description: Обрабатывайте ошибки API SandBase по семейству эндпоинтов, HTTP-статусу, безопасности повторной попытки и документированной структуре ответа.
---

# Обработка ошибок для AI-клиентов {#error-handling-for-ai-clients}

SandBase не предоставляет одну универсальную схему ошибок. Сначала ветвитесь по HTTP-статусу, затем разбирайте форму ответа,
документированную для семейства endpoint. Не предполагается, что каждый ответ содержит `code`, `param`, `request_id` или
определённую строку сообщения.

## Формы публичных ответов {#public-response-shapes}

Промежуточное ПО core `/v1/*` и несколько endpoint для моделей или ресурсов возвращают плоскую ошибку:

```json
{"error":"organization rate limit exceeded"}
```

Ресурсы платформы Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) возвращают объект в стиле OpenAI со стабильным `code`. См. [Ошибки платформы Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Шлюзы, совместимые с OpenAI, сохраняют совместимый с OpenAI envelope. `POST /v1/messages` сохраняет
совместимый с Anthropic envelope:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Обработка HTTP-статусов {#http-status-handling}

| Статус | Значение | Действие клиента |
|---|---|---|
| `400` | Неверный ввод или неподдерживаемый параметр | Исправьте запрос, используя выбранный endpoint и схему модели. |
| `401` | Отсутствует, недействителен, отозван или истёк credential | Замените или обновите credential; не повторяйте без изменений. |
| `402` | Запрос не может быть профинансирован или достигнут лимит расходов | Сначала устраните ограничения биллинга или ключа, затем повторите. |
| `403` | У credential нет прав, или слой совместимости отображает сбой расходов в 403 | Проверьте документированный envelope и используйте авторизованный ключ. |
| `404` | Модель или ресурс не найдены | Проверьте текущее имя модели или ID ресурса. |
| `409` | Конфликт состояния ресурса | Сначала прочитайте актуальное состояние ресурса, прежде чем решать, безопасен ли повтор. |
| `429` | Лимит запросов организации в минуту или лимит параллелизма | Повторяйте с ограниченным экспоненциальным backoff и jitter. |
| `500`, `502`, `503`, `504` | Временный сбой SandBase или upstream | Повторяйте только если операцию безопасно повторить. |

## Сообщения аутентификации и ограничения скорости {#authentication-and-rate-limit-messages}

Документированные сообщения аутентификации включают:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Scoped key, используемый вне своей области, возвращает `403` с вложенным body вместо этого: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Ресурсы платформы Agents возвращают тот же `code` в собственном envelope.

Сообщение об ограничении скорости LLM — `organization rate limit exceeded` (лимит запросов организации в минуту,
общий для всех её API keys). Ограничения для изображений и free-model (`:free`) возвращают сообщение, которое называет лимит и
top-up, повышающий его. Ответ `429` в настоящее время не включает заголовки `Retry-After` или `X-RateLimit-*`. Значения по умолчанию
зависят от уровня аккаунта; см. [Rate limits](/guides/rate-limiting#default-limits-by-account-level) и
[Concurrency limits](/guides/concurrency-limits#default-limits).

## Поиск модели и ресурса {#model-and-resource-lookup}

Используйте `GET /v1/models`, чтобы обнаружить включённые ID моделей, и `GET /v1/models/{id_or_name}`, чтобы проверить модель перед
выполнением. Рассматривайте ID ресурса как opaque и проверяйте его с помощью соответствующей операции list или get. Не конструируйте
другой polling URL из префикса ID.

## Алгоритм повторных попыток {#retry-algorithm}

Используйте ограниченный экспоненциальный backoff с jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Применяйте следующие правила:

- повторяйте `429` после задержки, вычисленной клиентом;
- повторяйте transient `5xx` ответы только небольшое, ограниченное число раз;
- не повторяйте без изменений запрос `400`, `401`, `402`, `403` или `404`;
- проверяйте idempotency перед повторением любого create, trigger или external-action запроса;
- сохраняйте частичный output, когда stream завершается сбоем, и решайте, безопасно ли продолжать или перезапускать;
- показывайте вызывающей стороне итоговый HTTP-статус и очищенную endpoint-specific ошибку.

## Ошибки платформы Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections и Secrets возвращают один envelope. Для большинства кодов `message` — это фиксированное, безопасное предложение; `invalid_request` может содержать краткое объяснение, например, какая форма ввода или опция не поддерживается. Ветвитесь по `code`, а не по `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` — `authentication_error` для 401, `server_error` для 5xx и `invalid_request_error` в остальных случаях.

| HTTP | `code` | Значение | Что делать |
|---|---|---|---|
| 400 | `invalid_request` | Неправильные или неизвестные поля, неудачная валидация или неподдерживаемая опция | Исправьте запрос; не повторяйте без изменений |
| 400 | `skill_not_found` | Указанный Skill или версия недоступны | Исправьте `skills` у Agent |
| 401 | `unauthorized` | Отсутствуют, недействительны или конфликтуют заголовки API key | Проверьте `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Исчерпан лимит расходов ключа или баланс организации | Пополните баланс или увеличьте лимит |
| 403 | `insufficient_scope` | Ключ имеет ограниченную область и не может использовать ресурсы Agents | Используйте стандартный ключ, созданный в Console |
| 403 | `org_disabled` | Организации не разрешено запускать Agents | Обратитесь в поддержку |
| 404 | `not_found` | Ресурс не существует в вашей организации | Проверьте ID |
| 409 | `conflict` | Устаревший `row_version`, состояние, не допускающее изменение, или повторно использованный `Idempotency-Key` с другим body | Снова прочитайте ресурс, затем решите |
| 409 | `session_input_pending` | Предыдущий ввод всё ещё доставляется | Подождите; не отправляйте снова с новым ключом |
| 409 | `session_input_expired` | Срок приёма ввода истёк | Проверьте history перед повторной отправкой |
| 409 | `session_environment_unavailable` | Среда выполнения недоступна | Подождите или создайте новый Session |
| 413 | `request_too_large` | Body запроса или зафиксированная из него конфигурация Session превышает лимит размера | Отправьте меньший body; не повторяйте без изменений |
| 429 | `quota_exceeded` | Превышена квота Agents | Повторите позже |
| 502 | `executor_rejected`, `executor_contract_error` | Слой выполнения отклонил запрос или ответил неожиданно | Проверьте конфигурацию Agent, затем повторите |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Зависимость временно недоступна | Повторяйте с backoff и тем же `Idempotency-Key` |

`skill_runtime_incompatible` также может появляться; он возвращается как 503 с сообщением `internal error`.

## Сбои потоковой передачи {#streaming-failures}

После того как потоковый ответ начался, сбой может прийти в формате stream протокола вместо нового
HTTP-статуса. Считайте stream неполным, закройте его, сохраните любой частичный content, необходимый приложению, и
повторяйте только если запрос безопасно повторить.

## См. также {#see-also}

- [Коды ошибок](/api-reference/errors) — публичные форматы ответов и распространённые HTTP-статусы
- [Rate limits](/guides/rate-limiting) — обработка 429 и сглаживание запросов
- [Ошибки и повторные попытки](/guides/error-handling) — шаблоны реализации
- [Аутентификация](/api-reference/authentication) — поддерживаемые credential и жизненный цикл ключей
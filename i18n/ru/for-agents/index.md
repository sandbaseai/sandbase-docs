---
i18nSource: eadadb3edba4094d
title: Документация, читаемая ИИ
description: Всё, что нужно ИИ-агенту, чтобы найти и использовать API SandBase — сводка на одной странице.
---

# Обзор API, удобный для AI {#ai-friendly-api-overview}

::: info Контракт сессии
Session (`ses_*`) запускает одну сохранённую версию Agent; создавайте её напрямую через `POST /v1/agents/sessions`. Экземпляры во время выполнения остаются внутренними и никогда не возвращаются.
:::

> Краткая справка для людей и AI agents. Для текстовых версий, оптимизированных для ingestion LLM, см. [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Что такое SandBase? {#what-is-sandbase}

SandBase — это платформа инфраструктуры AI agent. Один API key может получать доступ к включённым Models и APIs в областях языка, изображений, видео, аудио, поиска и данных, а также к рабочим процессам Agent. Изучайте текущий каталог, а не полагайтесь на фиксированное число.

## Базовый URL API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Аутентификация {#authentication}

Все запросы требуют Bearer token:

```
Authorization: Bearer sk-YOUR_KEY
```

Получите свой key в [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Быстрый пример {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Основные API {#core-apis}

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/v1/chat/completions` | Чат, совместимый с OpenAI; дополнительные возможности зависят от выбранной model |
| `POST` | `/v1/messages` | API messages, совместимый с Anthropic |
| `POST` | `/v1/run` | Отправка генерации model с использованием её model-specific schema |
| `GET` | `/v1/run/{id}` | Опрос статуса асинхронной генерации и получение результатов |
| `GET` | `/v1/models` | Список включённых logical models; по умолчанию — тип LLM |
| `GET` | `/v1/models/{id_or_name}` | Получение сведений о model, schema, capabilities и pricing |
| `GET` | `/v1/tasks/{task_id}/cost` | Получение стоимости и использования task |

## Дополнительные группы API {#additional-api-groups}

Помимо основных API генерации, SandBase предоставляет API для управления жизненным циклом agent. См. [Руководство по AI API](./full) для типовых рабочих процессов и [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) для полного контракта.

| Group | Key routes | Purpose |
|-------|------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Создание и версионирование сохранённых определений Agent |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Запуск Agent, отправка input и потоковая передача live events |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Версионируемые наборы инструкций, которые монтируют Agents |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Удалённые HTTPS MCP tools и их write-only Bearer tokens |

Ресурсы платформы Agents принимают `Authorization: Bearer` или `X-API-Key` и при сбое возвращают `{"error":{"type","code","param","message"}}`.

## Модель ценообразования {#pricing-model}

Оплата по факту использования. Pricing зависит от model и может изменяться независимо от этой страницы:

- **Model pricing**: читайте текущую формулу и единицы выбранной model в `model_card`
- **Token pricing**: может включать input, output, cache или reasoning components, если это объявлено данной model
- **Media and other operations**: могут использовать единицы за запрос, длительность, разрешение или другие model-specific units
- **Data APIs** (search, social, scraping, e-commerce, finance): каждая organization получает 100 бесплатных вызовов в день UTC, общих для всех подходящих data APIs; после этого вызовы тарифицируются за каждый вызов, а не блокируются. В MCP подходящие tools показывают `pricing.free_quota` в `sandbase_inspect`, а `sandbase_account` возвращает `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). См. [Ежедневные бесплатные вызовы API](/guides/billing#daily-free-api-calls).

Узнайте текущий model ID с помощью `GET /v1/models`, затем проверьте `GET /v1/models/{id_or_name}` перед отправкой запроса. Не предполагайте, что pricing или cache discounts общие для разных providers.

Когда операция возвращает task ID, проверьте записанную стоимость:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Ограничения скорости {#rate-limits}

Поминутные лимиты для запросов LLM, image и free-model, а также лимит concurrency зависят от account level организации и общие для всех её API keys. См. [Rate limits](/guides/rate-limiting#default-limits-by-account-level). Ответ `429` не включает заголовки quota или `Retry-After`; используйте bounded exponential backoff с jitter. См. [Error Guide](./errors).

---

## Дополнительные материалы {#further-reading}

- [AI API Guide](./full) — основные рабочие процессы, формы request/response и примеры curl
- [Models & Pricing](./models) — live model discovery, pricing и рекомендации по capabilities
- [Error Guide](./errors) — документированные формы response, обработка HTTP и безопасные retry
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 в машиночитаемом виде

## Текстовые версии (для AI agents) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Краткое summary (~60 lines) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Расширенное руководство по API для AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Машиночитаемая спецификация OpenAPI 3.1 |
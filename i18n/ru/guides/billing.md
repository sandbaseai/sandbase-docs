---
i18nSource: 9b70935eb68b9dc1
title: Цены и использование
description: Узнайте актуальные цены моделей, проверьте стоимость задач и безопасно управляйте оплатой SandBase.
---

# Цены и использование {#pricing-and-usage}

SandBase использует оплату по мере использования. Доступность моделей, формулы цен, множители кэша и сборы, зависящие от возможностей, могут изменяться независимо, поэтому интеграциям следует читать актуальные метаданные, а не полагаться на скопированные таблицы цен.

## Ежедневные бесплатные API-вызовы {#daily-free-api-calls}

Каждая организация получает 100 бесплатных вызовов data API (search, social, scraping, e-commerce, finance) в сутки по UTC. Лимит общий для всех подходящих data API и всех ключей организации и сбрасывается в 00:00 UTC. LLMs и media models не подходят. Некоторые data API тоже не подходят: более дорогие или с формульной ценой, такие как некоторые batch endpoints, crawl endpoints, Xiaohongshu PGY и маршруты Douyin Xingtu `kol-*`, тарифицируются с первого вызова. Чтобы проверить tool, запустите `sandbase_inspect`: подходящие tools содержат `pricing.free_quota`, а tools без него всегда тарифицируются.

- Вызовы в пределах лимита не оплачиваются, и организация с нулевым балансом всё равно может ими пользоваться.
- После 100-го вызова подходящие вызовы продолжают работать и тарифицируются за каждый вызов по цене, указанной tool. Они не отклоняются и не ограничиваются по rate limit из-за исчерпания лимита.
- Неиспользованные вызовы не переносятся на следующий день.

В [SandBase MCP tools](/setup/) `sandbase_inspect` помечает подходящие tools с помощью `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` возвращает сегодняшний лимит как `free_api_quota` с
`daily_limit`, `used_today`, `remaining` и `resets_at`; `used_today` и `remaining` опускаются, когда счётчик
временно недоступен. После завершения run `sandbase_run` и `sandbase_run_get` сообщают `free_quota_status`:
`free` (покрыто лимитом), `overage` (тарифицируется после исчерпания лимита) или `degraded` (не тарифицируется,
поскольку счётчик лимита был недоступен).

## Управление биллингом в Console {#manage-billing-in-the-console}

Используйте **Developer → Billing**, чтобы просматривать баланс, покупать кредиты, настраивать auto top-up, погашать coupons и управлять настройками биллинга, доступными вашей организации. Откройте **Developer → Activities → Usage** для сводок по запросам, токенам и стоимости на уровне организации.

::: info Публичная граница API
Эндпоинты баланса, top-up, экспорта billing и использования на уровне организации в настоящее время не входят в поддерживаемый public API. Не автоматизируйте сетевые запросы Console и не полагайтесь на внутренние маршруты Console.
:::

## Узнать текущую цену модели {#read-current-model-pricing}

Сначала найдите включённую модель:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Затем запросите её полную model card:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Эндпоинт списка оптимизирован для обнаружения и намеренно не включает подробные цены на токены, кэш и reasoning. Читайте подробную цену выбранной модели из `model_card` в ответе с деталями. Не существует универсальной формулы, которая применима к каждой LLM, media model, embedding model или API capability.

## Проверить зафиксированную стоимость одной task {#check-one-task-s-recorded-cost}

Когда операция возвращает task ID, запросите её запись о settlement:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Ответ различает текущую `cost` и `estimated_cost` и сообщает, является ли settlement окончательным. Не используйте `cost` для сверки billing, пока `settled` не станет `true`. Записи task — это operational lookup data, а не accounting ledger. Для сверки и более долгосрочного хранения используйте billing records и CSV exports, доступные в **Developer → Activities → Usage**.

## Практики контроля затрат {#cost-control-practices}

- Перед запуском новой workload сначала получите актуальную model card.
- Проверяйте `capability_tags`, `supported_modes` и `unified_schema`; более дешёвые альтернативы полезны только тогда, когда они поддерживают требуемое поведение входа и выхода.
- Ограничивайте ненужный prompt context и задавайте подходящий лимит output-token, когда выбранная модель это поддерживает.
- Рассматривайте caching как зависящий от модели. Проверяйте model card и возвращаемые поля usage вместо того, чтобы предполагать скидку на уровне provider.
- Сохраняйте task IDs только для task-cost lookup; для асинхронной работы `/v1/run` сохраняйте возвращаемый opaque run ID и опрашивайте `GET /v1/run/{id}` только пока status равен `pending` или `running`.
- Используйте controls расходов, доступные в Console для вашей организации.

## Ошибки оплаты {#payment-errors}

API operation может вернуть HTTP `402`, когда у организации недостаточно средств для запроса. Форматы error envelope различаются в зависимости от compatibility surface API, поэтому обрабатывайте HTTP status и документированный error object, а не сопоставляйте одну строку сообщения. После решения вопросов с billing в Console повторите попытку в соответствии с правилами idempotency и recovery для этой operation.

Видео submissions также проверяются на соответствие их estimated cost до начала. Одно пополнение на $10 или больше повышает уровень вашего account, что позволяет одновременно запускать больше task и выполнять больше запросов в минуту. См. [Ограничения на параллелизм](/guides/concurrency-limits) и [Ограничения скорости](/guides/rate-limiting).

См. [Модели и цены](/for-agents/models), [Стоимость task](/api-reference/tasks/cost) и
[Ошибки](/api-reference/errors) для актуальных public contracts.
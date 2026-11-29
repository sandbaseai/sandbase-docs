---
i18nSource: db83eea22d1dbfa8
title: Ограничения скорости
description: Безопасно обрабатывайте ограничения скорости API SandBase с помощью ограниченных повторных попыток, джиттера, очередей и обработки запросов с учетом идемпотентности.
---

# Ограничения частоты запросов {#rate-limits}

В вашей организации установлены ограничения на количество запросов в минуту на основе [уровня аккаунта](/guides/concurrency-limits#default-limits).
Они общие для всех API key в организации и учитываются по скользящему окну в одну минуту. Upstream model
providers также могут возвращать собственные ответы `429 Too Many Requests`.

## Стандартные лимиты по уровню аккаунта {#default-limits-by-account-level}

Ваш уровень определяется вашим крупнейшим единовременным платным пополнением, как описано в [Concurrency limits](/guides/concurrency-limits#default-limits).

| Уровень | Единовременное пополнение | Запросы LLM / мин | Запросы изображений / мин | Бесплатные модели / мин |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | По умолчанию | 120 | 20 | 30 |
| Silver | $10 или больше | 600 | 60 | 60 |
| Gold | $100 или больше | 2,000 | 300 | 200 |
| Platinum | $500 или больше | 5,000 | 1,000 | 500 |
| Diamond | Свяжитесь с отделом продаж | Custom | Custom | Custom |

- **Запросы LLM** учитывают `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, а также конечные точки Gemini `generateContent` и `streamGenerateContent`, включая image models, вызываемые через Gemini `generateContent`.
- **Запросы изображений** учитывают image models, отправленные через `POST /v1/run`, `POST /v1/chat/completions`, и конечные точки OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Image model, вызванная через Chat Completions, засчитывается и в лимит LLM, и в лимит изображений. Image models, вызванные через Gemini `generateContent`, засчитываются только в лимит LLM.
- **Бесплатные модели** — это модели, чей ID заканчивается на `:free`, например `deepseek/deepseek-v4.1-flash:free`. Они учитываются отдельно от лимита LLM, и применяются оба ограничения. Платная модель с тем же ID без `:free` не имеет лимита бесплатных моделей.
- Лимиты **Diamond** настраиваются для вашей нагрузки совместно с отделом продаж SandBase. [Свяжитесь с отделом продаж](https://www.sandbase.ai/contact-sales), если вам нужны лимиты выше Platinum.
- Лимит, установленный SandBase для вашей организации, заменяет стандартный лимит LLM, независимо от того, выше он или ниже. Он также применяется к `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, а также к совместимым с Volcengine и Tripo конечным точкам задач, для которых нет стандартного лимита LLM. Все API key в организации учитываются в одних и тех же лимитах, поэтому создание дополнительных ключей их не увеличивает.
- Если вашей нагрузке нужен более высокий лимит, обратитесь в поддержку SandBase, указав организацию, приложение, ожидаемую устойчивую скорость и ожидаемый пиковый всплеск.
- Конечные точки опроса, такие как `GET /v1/run/{id}`, не учитываются.

## Обработка ответа 429 {#handle-a-429-response}

Ответы на rate-limit, сгенерированные платформой для `/v1/*`, используют простой формат тела ошибки:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Лимиты изображений и бесплатных моделей возвращают сообщение, начинающееся с `Image rate limit reached` или
`Free model rate limit reached`, и указывают название лимита, пополнение, которое его повышает, и (для бесплатных моделей) платную модель,
на которую нужно переключиться. Совместимые с протоколом конечные точки возвращают тот же `429` в собственной оболочке ошибки,
например в формате ошибки Anthropic или Google. Ответ, пришедший от provider, может использовать формат ошибки совместимой конечной точки
и может включать заголовки rate-limit от provider.

Заголовки `Retry-After` и заголовки с оставшейся квотой не гарантируются. Если `Retry-After` присутствует, соблюдайте его. В противном случае используйте
экспоненциальную задержку с jitter и ограничением на максимальное число попыток.

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

OpenAI SDK также поддерживает встроенные повторные попытки через `max_retries`. Осознанно выбирайте либо повторные попытки SDK, либо цикл повторных попыток
в приложении, чтобы повторы не умножались на разных уровнях.

## Повторяйте только безопасные операции {#retry-only-safe-operations}

Повторный запрос на inference может создать вторую генерацию и повлечь дополнительные расходы. Повторяйте его только если ваше
приложение допускает повторную генерацию. Не выполняйте автоматический повтор запроса, изменяющего состояние, если только операция не документирует
идемпотентность или ваше приложение не может доказать, что первая попытка не удалась.

Для потоковых запросов `429` обычно приходит до начала потока. Как только байты начали поступать, считайте разрыв соединения
прерванной генерацией, а не предполагаемым rate-limit error. Сохраняйте или отбрасывайте частичный вывод в соответствии с
требованиями вашего продукта; новый запуск создаёт новую генерацию.

## Контролируйте пропускную способность {#control-throughput}

- Ограничивайте concurrency вместо того, чтобы выпускать неограниченную batch-операцию сразу.
- Ставьте bursty work в очередь и сглаживайте скорость отправки.
- Избегайте дублирующихся запросов и кэшируйте повторно используемые результаты, когда это позволяют требования к privacy и freshness.
- Используйте отдельные ключи для ownership, spending controls и revocation — не для обхода platform limits.
- Записывайте endpoint, model, HTTP status и очищенное тело ошибки для troubleshooting.
- Обращайтесь в поддержку SandBase, когда нагрузке нужен более высокий лимит, чем предоставляет её account level.

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

Concurrency — это не то же самое, что requests per minute. Настраивайте оба параметра с учётом наблюдаемой latency и лимитов
вашего account level.

::: info Ежедневные бесплатные API-вызовы
100 бесплатных data API calls организации в сутки по UTC — это billing allowance, а не rate limit. Вызовы сверх него
оплачиваются за каждый вызов, а не отклоняются. См. [Daily free API calls](/guides/billing#daily-free-api-calls).
:::

::: tip Concurrency
Отправка задач также ограничена тем, сколько задач ваша организация может выполнять одновременно, в зависимости от уровня аккаунта:
все типы моделей на `POST /v1/run` и `/v1/api/*` на Bronze и Silver, а также video tasks на каждой конечной точке.
Этот `429` сообщает `organization concurrency limit exceeded` и снимается, когда завершается выполняющаяся задача, а не по таймеру. См.
[Concurrency limits](/guides/concurrency-limits).
:::

## Связанная документация {#related-guidance}

- [Обработка ошибок](/guides/error-handling)
- [Потоковая передача](/guides/streaming)
- [Справочник по ошибкам API](/api-reference/errors)
- [API keys](/getting-started/api-keys)
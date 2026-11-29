---
i18nSource: 7ac5e20719822439
title: Ограничения параллельности
description: Сколько задач ваша организация может выполнять одновременно, как лимит масштабируется в зависимости от уровня аккаунта и как обрабатывать 429 и 402 при отправке видео.
---

# Ограничения параллелизма {#concurrency-limits}

Ограничения параллелизма определяют, сколько задач ваша организация может одновременно выполнять. У каждой организации есть уровень аккаунта, и именно этот уровень задаёт её лимит параллелизма. Когда вы достигаете лимита, новые отправки на проверяемых конечных точках ниже отклоняются с `429`, пока одна из выполняющихся задач не завершится. Они не ставятся в очередь.

Лимит применяется ко всей организации, для всех API keys. Какие отправки проверяются, зависит от конечной точки:

- `POST /v1/run` и вызовы Platform API через `/v1/api/{vendor}/...` проверяются для всех типов моделей, включая операции image, audio, LLM и data API, на Bronze и Silver. На Gold и Platinum учитываются только video-задачи.
- Другие конечные точки, такие как Chat Completions, Responses, Messages, OpenAI Images, а также совместимые с протоколом конечные точки Gemini и Volcengine, проверяют только video-отправки.

## Как это работает {#how-it-works}

Когда вы отправляете проверяемую задачу, SandBase подсчитывает задачи, которые ваша организация сейчас выполняет, то есть задачи в состояниях `pending` или `running`. Если это число уже равно вашему лимиту, отправка немедленно отклоняется с `429`. Задача не создаётся, и списание не производится.

На Bronze и Silver подсчёт охватывает каждый выполняющийся запрос в вашей организации, а не только video. Потоковый chat completion, который всё ещё открыт, когда вы отправляете проверяемую задачу, занимает один слот. Если одна и та же организация одновременно выполняет длинные потоковые chats и video jobs, учитывайте все их при планировании ёмкости. На Gold и Platinum учитываются только выполняющиеся video-задачи.

Слот освобождается, как только задача достигает финального состояния (`completed`, `failed` или `timeout`). С вашей стороны ничего освобождать не нужно. Поскольку слоты освобождаются при завершении задач, а не по таймеру, этот `429` отличается от поминутного [rate limit](/guides/rate-limiting). Ожидание фиксированного интервала не гарантирует освобождение слота. Вместо этого дождитесь завершения одной из ваших задач.

## Лимиты по умолчанию {#default-limits}

Каждая новая организация начинает с уровня **Bronze** и лимита в 2 одновременные задачи. Ваш уровень автоматически повышается в зависимости от суммы одного успешного top-up.

| Уровень | Один top-up | Параллелизм |
|-------|---------------|-------------|
| Bronze | По умолчанию | 2 tasks |
| Silver | $10 или больше | 10 tasks |
| Gold | $100 или больше | 20 videos |
| Platinum | $500 или больше | 100 videos |
| Diamond | Свяжитесь с sales | Custom |

- **Один top-up, а не накопительная сумма.** Два top-up по $60 оставят вас на Silver. Один top-up на $100 переведёт вас на Gold.
- **Только повышение.** Более поздний, меньший top-up никогда не понижает ваш уровень.
- **Только платные top-up.** Promotional credits, sign-up credits и coupons не меняют ваш уровень.
- **Вступает в силу сразу.** Новые лимиты применяются к вашему следующему запросу после успешной оплаты.
- **Gold и Platinum учитывают только videos.** Другие выполняющиеся задачи не используют их слоты. Поминутные лимиты для LLM и image-запросов перечислены в [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

## Увеличение лимита {#increasing-your-limit}

Самый прямой способ повысить лимит — сделать один top-up, который достигнет следующего порога в таблице выше.

Для более чем 100 одновременных videos или для ежемесячной кредитной линии [свяжитесь с sales](https://www.sandbase.ai/contact-sales) или напишите на [contact@sandbase.ai](mailto:contact@sandbase.ai) по поводу уровня **Diamond**. Лимиты Diamond согласуются с sales SandBase под вашу нагрузку. Уровень настраивается командой SandBase и никогда не изменяется top-up'ами.

## Проверка кредита при отправке video {#credit-check-on-video-submissions}

Помимо проверки параллелизма, SandBase оценивает стоимость каждой video-задачи перед её принятием. Если оценка превышает доступный кредит (balance плюс любая credit line), отправка отклоняется с `402`. Задача не создаётся, и списание не производится.

- Каждая отправка проверяется по вашему текущему балансу. За ещё выполняющиеся задачи списание ещё не произошло, поэтому оставляйте запас, если отправляете несколько videos одновременно.
- Если цена модели зависит от output, который существует только после выполнения, стоимость нельзя оценить заранее. Отправка принимается, а списание производится обычным образом, когда задача завершается.

## Обработка ошибок параллелизма {#handling-concurrency-errors}

### 429: достигнут лимит параллелизма {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Заголовок `Retry-After` не отправляется. Лимит известен заранее, поэтому самый надёжный подход — никогда его не превышать. Ограничьте на стороне клиента число video-задач, находящихся в работе, и отправляйте следующую только после завершения предыдущей:

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

Если вы всё же получаете `429`, например потому, что другая служба в той же организации тоже отправляет задачи, сделайте back off и повторите попытку. Используйте exponential backoff с jitter и прекращайте попытки после ограниченного числа повторов, а не повторяйте запросы в tight loop.

### 402: недостаточно кредита для этого video {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Не повторяйте попытку. Пополните баланс или выберите меньшую длительность либо более низкое разрешение, чтобы стоимость была ниже.

### Совместимые API {#compatible-apis}

Совместимые с протоколом конечные точки возвращают эти ошибки в своём собственном нативном формате. Например, совместимая с Volcengine конечная точка `/api/v3/contents/generations/tasks` возвращает `RateLimitExceeded` для `429` и `AccountOverdueError` для `402`.

## Связанные материалы {#related}

- [Rate limits](/guides/rate-limiting): поминутные лимиты запросов
- [Pricing](/guides/billing): credits и top-up'ы
- [Errors](/api-reference/errors): все коды ошибок
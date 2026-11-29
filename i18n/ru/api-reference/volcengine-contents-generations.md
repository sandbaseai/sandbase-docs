---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Генерируйте видео Seedance 2.0 и 2.5 через протокол задач Volcengine Ark Contents Generations, включая входные данные, опрос статуса, биллинг и медиа Assets.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Отправьте задачу на создание видео Seedance. При успешной отправке возвращается HTTP 200 и id задачи SandBase.
  groups:
    - title: Тело запроса
      fields:
        - name: model
          type: string
          required: true
          description: "Поддерживаемый идентификатор модели: bytedance/seedance/2.0-official или bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Введённый текст и необязательные медиа-входы. Формы элементов проверяются моделью.
        - name: duration
          type: integer
          required: false
          description: Передаётся модели без изменений. Применяется проверка модели.
        - name: resolution
          type: string
          required: false
          description: Передаётся модели без изменений. Применяется проверка модели.
        - name: ratio
          type: string
          required: false
          description: Передаётся модели без изменений. Применяется проверка модели.
        - name: generate_audio
          type: boolean
          required: false
          description: Передаётся модели без изменений. Запрашивайте сгенерированное аудио, если поддерживается.
  examples:
    - label: Text to video
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "bytedance/seedance/2.0-official",
            "content": [{"type": "text", "text": "A paper boat crossing a rain puddle"}],
            "duration": 5,
            "resolution": "720p"
          }'
  response:
    status: 200 OK
    code: '{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }'
---

<ApiReferencePage />

## Руководство по Seedance {#seedance-guide}

Seedance генерирует видео из текста, начальных и конечных кадров, а также мультимодальных референсов, таких как изображения, видео и
аудио. Используйте его для всего: от простого клипа text-to-video до режиссируемого кадра, который следует за визуальным объектом, движением камеры
и саундтреком.

Генерация выполняется асинхронно. Отправьте задачу, затем опрашивайте её, пока она не достигнет терминального статуса.

## Выбор модели {#choosing-a-model}

| `model` | Лучше всего подходит для | Разрешения вывода |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | Доставки в 1080p и самого высокого доступного разрешения вывода | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | Более дешёвой генерации, когда достаточно 480p или 720p | 480p, 720p |

Обе модели принимают одинаковый мультимодальный ввод и поддерживают сценарии text-to-video, image-to-video и мультимодальные
референсы в одной и той же форме запроса. Выбирайте `2.0-official`, когда 480p или 720p достаточно для ваших задач и нужен более дешёвый
вариант. Выбирайте `2.5-official`, когда вам нужен 1080p.

## Справочник API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Список задач, а также отмена или удаление задачи не поддерживаются. Сохраните возвращённый `id` задачи, чтобы получить результат.

Аутентифицируйте каждый запрос тем же API key, который использовался для создания задачи:

```
Authorization: Bearer $SANDBASE_API_KEY
```

Значение `model` должно совпадать с одним из имён в [Выбор модели](#choosing-a-model). Опрос — поддерживаемый способ
получения результатов; не полагайтесь на `callback_url` для этого endpoint.

## Быстрый старт {#quickstart}

Отправьте задачу:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "A slow cinematic push across an alpine lake at sunrise"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5,
    "generate_audio": true
  }'
```

```json
{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }
```

Опросите задачу по этому id каждые 5–10 секунд, пока `status` не станет `succeeded`, `failed`, `expired` или `cancelled`:

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/158d2649-e01d-45b9-b88a-ef3c450c601c \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "158d2649-e01d-45b9-b88a-ef3c450c601c",
  "model": "bytedance/seedance/2.5-official",
  "status": "succeeded",
  "created_at": 1787059000,
  "updated_at": 1787059150,
  "content": { "video_url": "https://media.sandbase.ai/files/158d2649.../0.mp4" },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

Сгенерированное видео доступно по адресу `content.video_url`.

## Выберите рабочий процесс ввода {#choose-an-input-workflow}

API поддерживает семь распространённых рабочих процессов ввода. Каждый элемент в `content` имеет `type`; комбинация типов элементов и
ролей определяет рабочий процесс:

| Цель | Комбинация `content` | Используйте, когда |
| --- | --- | --- |
| Text to video | Text | Сцену можно полностью описать в prompt |
| Анимировать начальный кадр | Text (optional) + image с `first_frame` | Первый кадр должен совпадать с предоставленным изображением |
| Переход между двумя кадрами | Text (optional) + `first_frame` + `last_frame` | Нужны контролируемые начало и конец кадра |
| Следовать визуальному референсу | Text (optional) + image с `reference_image` | Объект, продукт, костюм или визуальный стиль должны оставаться узнаваемыми |
| Следовать движению или языку камеры | Text (optional) + video с `reference_video` | Движение, тайминг, ритм монтажа или движение камеры берутся из референсного клипа |
| Добавить аудио-референс | Text/image/video + audio с `reference_audio` | Диалог, музыка, голос или звуковой дизайн должны направлять результат |
| Полное мультимодальное управление | Text + image + video + audio references | Разные assets управляют внешним видом, движением и звуком в одном кадре |

Audio не может использоваться отдельно. Каждый запрос, который включает элемент audio, должен также включать как минимум один элемент text, image или video.

### Формы элементов content {#content-item-shapes}

```json
{ "type": "text", "text": "A puppy running across a sunlit lawn" }
```

```json
{ "type": "image_url", "image_url": { "url": "https://example.com/ref.jpg" }, "role": "reference_image" }
```

```json
{ "type": "video_url", "video_url": { "url": "https://example.com/ref.mp4" }, "role": "reference_video" }
```

```json
{ "type": "audio_url", "audio_url": { "url": "https://example.com/bgm.mp3" }, "role": "reference_audio" }
```

`role` указывает, как модель должна использовать asset:

| Asset | `role` | Эффект |
| --- | --- | --- |
| Image | `first_frame` | Использовать изображение как начальный кадр |
| Image | `last_frame` | Использовать изображение как конечный кадр; включите `first_frame` в том же запросе |
| Image | `reference_image` | Использовать в качестве референса объект, композицию, продукт, костюм или визуальный стиль |
| Video | `reference_video` | Использовать в качестве референса движение, работу камеры, тайминг или ритм монтажа |
| Audio | `reference_audio` | Использовать в качестве референса голос, диалог, музыку или звуковой дизайн |

Элементы Image принимают либо публичный URL, либо встроенное значение `data:image/...;base64,...`. Референсы Video и Audio должны
использовать публичные URL, которые модель может скачать.

Добавление любого элемента `video_url` переводит запрос в режим video-to-video, что меняет rate токенов. См.
[Billing](#billing).

## Частые рецепты {#common-recipes}

Примеры ниже показывают тела запросов. Отправьте любой из них в endpoint создания задачи, показанный в [Быстрый старт](#quickstart).

### Анимировать первый кадр {#animate-a-first-frame}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "The woman slowly looks up and smiles as the camera gently pushes in"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 5,
  "generate_audio": true
}
```

### Создать переход от первого к последнему кадру {#create-a-first-to-last-frame-transition}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "A smooth transition from a bright afternoon into a neon-lit night"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"},
    {"type": "image_url", "image_url": {"url": "https://example.com/last-frame.jpg"}, "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 6
}
```

### Режиссировать кадр с референсами изображения, видео и аудио {#direct-a-shot-with-image-video-and-audio-references}

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "First-person fruit tea commercial, camera pushes in on the layered foam"},
      {"type": "image_url", "image_url": {"url": "https://example.com/ref.jpg"}, "role": "reference_image"},
      {"type": "video_url", "video_url": {"url": "https://example.com/ref.mp4"}, "role": "reference_video"},
      {"type": "audio_url", "audio_url": {"url": "https://example.com/bgm.mp3"}, "role": "reference_audio"}
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 11
  }'
```

Используйте prompt, чтобы назначить каждому референсу чёткую роль: например, «сохрани внешний вид продукта из изображения, используй
движение камеры из видео и следуй ритму аудио». Это надёжнее, чем просить каждый asset управлять всем результатом.

## Как написать эффективный prompt {#writing-an-effective-prompt}

Практичный prompt обычно следует такому порядку:

1. **Subject** — кто или что появляется в кадре.
2. **Action** — что меняется или движется.
3. **Scene** — место, время суток, погода и окружающие детали.
4. **Visual style** — cinematic, documentary, product commercial, animation и так далее.
5. **Camera** — кадрирование, ощущение объектива, движение камеры и cuts.
6. **Sound** — диалог, ambience, музыка или эффекты, когда включён `generate_audio`.

Явно указывайте, что должно оставаться стабильным. Например: «Этикетка продукта остаётся читаемой, камера делает один медленный
push-in, без scene cuts, естественный room tone». Когда присутствует несколько референсов, опишите, какую визуальную или
движенческую характеристику брать из каждого из них.
## Параметры вывода {#output-options}

| Параметр | Тип | По умолчанию | Значения |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` не поддерживает `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` выбирает соотношение на основе входных данных и запроса |
| `duration` | integer | `5` | 4 to 15 seconds, or `-1` to let the model choose within the supported range |
| `generate_audio` | boolean | `true` | Generate synchronized voice, sound effects, and background music |
| `seed` | integer | `-1` | `-1` to `2^32-1`. The same prompt and seed produce similar, not identical, output |
| `watermark` | boolean | `false` | Add an AI-generated watermark to the lower-right corner |
| `tools` | array | `[]` | `[{"type": "web_search"}]` enables web search while planning the shot |

### Управление задачей {#task-control}

| Параметр | Тип | По умолчанию | Примечания |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Тайм-аут задачи в секундах, от 3600 до 259200. По истечении этого срока задача становится `expired` |
| `service_tier` | string | `default` | Эти модели не поддерживают `flex` |
| `safety_identifier` | string | — | Непрозрачный идентификатор конечного пользователя, не более 64 символов. Отправляйте хэш, а не сырые персональные данные |

### Размер кадра {#frame-size}

`resolution` и `ratio` вместе определяют размеры в пикселях:

| Разрешение | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Статус задачи {#task-status}

| `status` | Значение | Что делать |
| --- | --- | --- |
| `queued` | Принята, ожидает запуска | Продолжайте опрашивать каждые 5 to 10 seconds |
| `running` | Генерируется | Продолжайте опрашивать |
| `succeeded` | Готово | Скачайте `content.video_url` |
| `failed` | Отклонено модерацией контента, или модель завершилась с ошибкой | Прочитайте `error.message`. Перед повторной попыткой скорректируйте запрос |
| `expired` | Превысила `execution_expires_after` | Отправьте снова |
| `cancelled` | Завершена до начала генерации | Отправьте снова |

### Поля задачи {#task-fields}

| Поле | Тип | Примечания |
| --- | --- | --- |
| `id` | string | Идентификатор задачи, возвращаемый при отправке |
| `model` | string | Значение `model`, которое вы отправили |
| `status` | string | См. выше |
| `created_at` | integer | Unix seconds |
| `updated_at` | integer | Unix seconds. Равно `created_at`, пока задача не завершится |
| `content` | object | Пусто, пока задача не завершится успешно. Содержит сгенерированный `video_url` |
| `usage` | object | Количество токенов. См. [Billing](#billing) |
| `error` | object | Присутствует для `failed` и `expired`. Содержит `code` и `message` |

### Полный поток на Python {#complete-python-flow}

```python
import os
import time

import requests

BASE_URL = "https://api.sandbase.ai/api/v3/contents/generations/tasks"
HEADERS = {
    "Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}",
    "Content-Type": "application/json",
}

task = requests.post(
    BASE_URL,
    headers=HEADERS,
    json={
        "model": "bytedance/seedance/2.5-official",
        "content": [
            {
                "type": "text",
                "text": "A quiet shoreline at sunrise, gentle waves, one slow camera push-in",
            }
        ],
        "ratio": "16:9",
        "resolution": "720p",
        "duration": 5,
        "generate_audio": True,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    print(data["status"])

    if data["status"] == "succeeded":
        print(data["content"]["video_url"])
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## Оплата {#billing}

Эти модели тарифицируются по `usage.completion_tokens`, которые задача сообщает после завершения. Ставка за токены зависит от двух
параметров:

- **Содержит ли вход видео.** Запросы video-to-video, то есть любой элемент `content` с типом `video_url`, тарифицируются по
  более низкой ставке, чем text-to-video.
- **Разрешение вывода.** Для `2.5-official` 1080p тарифицируется выше, чем 480p и 720p. Ставка `2.0-official` не зависит
  от разрешения.

`usage` сообщает `completion_tokens` и `total_tokens`, которые в настоящее время равны. Пока задача выполняется, оно пустое.
См. вашу [историю аккаунта](/api-reference/account/history) для фактических списаний, а
[руководство по ценам](/guides/billing) — для текущих ставок.

## Ошибки {#errors}

Неверный запрос сразу возвращает ошибку. Ошибка во время генерации появляется в задаче после опроса. В обоих случаях используется
объект `error` с машинно-читаемым `code` и понятным для человека `message`:

```json
{ "error": { "code": "InvalidParameter", "message": "model is required", "type": "BadRequest" } }
```

| HTTP | `code` | `type` |
| --- | --- | --- |
| 400 | `InvalidParameter` | `BadRequest` |
| 401 | `AuthenticationError` | `Unauthorized` |
| 403 | `PermissionDenied` | `Forbidden` |
| 404 | `ResourceNotFound` | `NotFound` |
| 429 | `RateLimitExceeded` | `TooManyRequests` |
| 500 | `InternalServiceError` | `InternalServerError` |
| 503 | `InternalServiceError` | `ServiceUnavailable` |

Типичные шаги для восстановления:

| Результат | Что попробовать |
| --- | --- |
| `400 InvalidParameter` | Проверьте имя модели, обязательный контент, роли, resolution, duration и URL-адреса ресурсов |
| Статус задачи `failed` с ошибкой проверки контента | Перепишите запрос или замените помеченный опорный ресурс перед повторной отправкой |
| Статус задачи `expired` | Отправьте новую задачу; для высоких разрешений или длинных клипов рассмотрите более длинный `execution_expires_after` |
| `429 RateLimitExceeded` | Ваша организация достигла лимита параллельных видео-задач или поминутного лимита; см. [Concurrency limits](/guides/concurrency-limits). Подождите завершения выполняющейся задачи или повторите с экспоненциальной задержкой |
| `503 ServiceUnavailable` | Повторите тот же запрос через короткую паузу |
## Используйте зарегистрированные медиа Assets {#use-registered-media-assets}

SandBase предоставляет официально совместимый протокол Asset по адресу `/v1/assets`. Запрос Asset и возвращаемая ссылка `asset://`
следуют официальному протоколу, а ссылка передаётся без изменений в нативном запросе ByteDance Contents
Generations. И `bytedance/seedance/2.5-official`, и `bytedance/seedance/2.0-official` принимают эту ссылку
там, где обычно принимают публичный HTTP(S) URL.

Полный рабочий процесс:

1. Зарегистрируйте доступный медиа URL с помощью `POST /v1/assets`.
2. Выполняйте запрос `GET /v1/assets/{external_id}`, пока провайдер не сообщит, что Asset можно использовать.
3. Поместите возвращённый `asset_url` в элемент `content` Seedance и отправьте задачу генерации.

### Официально совместимые операции Asset {#official-compatible-asset-operations}

| Method | Path | Назначение |
| --- | --- | --- |
| `POST` | `/v1/assets` | Зарегистрировать доступный медиа URL и получить официально совместимую ссылку `asset://` |
| `GET` | `/v1/assets/{external_id}` | Прочитать статус провайдера и получить текущий URL предпросмотра/загрузки |

Публичный API сейчас предоставляет регистрацию и поиск. Группы Asset, список, переименование, обновление и удаление
не являются публичными операциями. Assets принадлежат организации, связанной с API key.

### Шаг 1: зарегистрируйте Asset {#step-1-register-the-asset}

Отправьте доступный URL в `POST /v1/assets`. `asset_type` чувствителен к регистру и должен быть `Image`, `Video` или `Audio`:

```bash
curl -X POST https://api.sandbase.ai/v1/assets \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/product-reference.png",
    "asset_type": "Image",
    "name": "Product reference"
  }'
```

Сохраните `asset_url` из ответа:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Значение после `asset://` — это `external_id`, используемый официально совместимой операцией поиска.

### Шаг 2: проверьте готовность {#step-2-check-readiness}

Запросите Asset по `external_id`, без префикса `asset://`:

```bash
curl https://api.sandbase.ai/v1/assets/asset-20260710150403-hx4hf \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "external_id": "asset-20260710150403-hx4hf",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "status": "Active",
  "asset_type": "Image",
  "name": "Product reference",
  "download_url": "https://media.example.com/current-signed-url",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Рассматривайте `status` как открытое значение провайдера, а не как исчерпывающий enum. Подождите, пока провайдер сообщит о пригодном
состоянии, прежде чем отправлять задачу генерации; распространённое готовое значение — `Active`. `download_url` управляется провайдером и
может быть пустым во время обработки. Запрашивайте Asset снова, когда нужен текущий URL предпросмотра. Продолжайте использовать постоянный
`asset_url` в запросах Seedance вместо копирования `download_url`.

### Шаг 3: сгенерируйте с Asset {#step-3-generate-with-the-asset}

Поместите `asset_url` в поле URL, соответствующее типу медиа. В этом примере зарегистрированное изображение используется как визуальная
ссылка:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {
        "type": "text",
        "text": "Create a cinematic product shot. Keep the bottle shape and label from the reference image."
      },
      {
        "type": "image_url",
        "image_url": {"url": "asset://asset-20260710150403-hx4hf"},
        "role": "reference_image"
      }
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 5,
    "generate_audio": true
  }'
```

Ответ на создание возвращает task `id`. Опросите
`GET /api/v3/contents/generations/tasks/{task_id}` как описано на странице выбранной модели.

### Выберите элемент content и роль {#choose-the-content-item-and-role}

| Тип Asset | `content[].type` | Поле URL | Поддерживаемая роль | Используйте для |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Начать видео с этого точного кадра |
| Image | `image_url` | `image_url.url` | `last_frame` | Завершить на этом кадре; включите `first_frame` в том же запросе |
| Image | `image_url` | `image_url.url` | `reference_image` | Сохранить персонажа, продукт, композицию, костюм или визуальный стиль |
| Video | `video_url` | `video_url.url` | `reference_video` | Следовать движению, таймингу, работе камеры или ритму монтажа |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Следовать голосу, диалогу, музыке или звуковому дизайну |

Audio не может быть единственным входом. Комбинируйте Asset `reference_audio` с текстом, изображением или видео. Любой запрос, который
содержит `video_url`, использует тариф billing для video-to-video.

#### Пример Asset Video {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Пример Asset Audio {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### Прямой URL или ссылка `asset://`? {#direct-url-or-asset-reference}

| Input | Лучше всего, когда | Компромисс |
| --- | --- | --- |
| Public HTTP(S) URL | Медиа уже размещено и используется один раз | Самый быстрый путь, но URL должен оставаться доступным во время отправки задачи и получения провайдером |
| Ссылка `asset://` | Медиа повторно используется через официальный протокол Asset | Добавляет шаг регистрации/проверки готовности, но затем даёт постоянную ссылку для последующих задач Seedance |

Для параметров запроса, опроса, статусов задач и billing см. [руководство по Seedance](#seedance-guide) выше.

## Официальные ресурсы ByteDance {#official-bytedance-resources}
- [Документация по генерации видео Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [API создания задачи генерации contents](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Руководство по prompting для Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)
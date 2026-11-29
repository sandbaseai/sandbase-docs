---
i18nSource: 1ca587f67952664e
title: Аутентификация API
description: Аутентифицируйте API SandBase с помощью Bearer-токенов и поддерживаемых заголовков API-ключей, совместимых с протоколом.
---

# Аутентификация {#authentication}

SandBase использует API keys для аутентификации публичных API-запросов. На этой странице описаны поддерживаемые способы интеграции и
практики управления ключами. Аутентификация Console и её внутренние API не входят в контракт публичного API.

## Способы аутентификации {#authentication-methods}

Стандартные конечные точки SandBase `/v1/*` требуют Bearer token. Операции Anthropic Messages и Google Gemini-compatible также принимают свои нативные расположения API key, совместимые с SDK.

### Bearer token {#bearer-token}

Добавьте ключ в заголовок `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Это стандартный способ, используемый OpenAI-compatible SDKs.

### Anthropic Messages: заголовок x-api-key {#anthropic-messages-x-api-key-header}

Добавьте ключ в заголовок `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Этот заголовок поддерживается только `POST /v1/messages`. Другие публичные конечные точки его не извлекают; используйте Bearer
authentication для Chat Completions, `/v1/run` и resource APIs.

### Приоритет {#priority}

Только для `POST /v1/messages` `x-api-key` имеет приоритет, когда присутствуют оба заголовка.

### Google Gemini-compatible API keys {#google-gemini-compatible-api-keys}

Операции Gemini GenerateContent и Interactions принимают `x-goog-api-key`, `Authorization: Bearer …` или параметр запроса `key` — в таком порядке приоритета. Предпочитайте заголовок, потому что credentials в query-string могут попасть в журналы и историю браузера. См. [Google Gemini](/api-reference/gemini-generate-content) и [Gemini Interactions](/api-reference/gemini-interactions) для поддерживаемых путей.

### Логика извлечения {#extraction-logic}

Стандартные конечные точки читают только `Authorization: Bearer <key>`. Middleware Anthropic Messages сначала читает `x-api-key`
, а затем переходит к Bearer header. Resource платформы Agents принимают `Authorization: Bearer` или
`X-API-Key` (см. ниже). [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) также принимает любой из
заголовков и использует Bearer header, когда присутствуют оба. Отсутствие поддерживаемых credentials возвращает `401 Unauthorized`.

### Resource платформы Agents {#agents-platform-resources}

`/v1/agents*` (включая `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
и `/v1/skills*` принимают ключ в любом из заголовков:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Если отправлены и `Authorization: Bearer`, и `X-API-Key`, они должны содержать один и тот же ключ; разные значения возвращают `401 unauthorized`. Повторяющийся любой из заголовков также возвращает 401.
- `OpenAI-Beta` необязателен. Если он присутствует, он должен быть `agents=v1`.
- Для запросов на чтение требуется permission `agents.read`, а для записи — `agents.write`. Стандартные ключи, созданные в Console, имеют оба. Scoped SandBase-issued keys, такие как CLI Login keys, возвращают `403 insufficient_scope`.
- `402 spending_limit_exceeded` означает, что исчерпан spending limit ключа или баланс организации.
- Ошибки используют [Agents error envelope](/api-reference/errors#agents-platform-errors), а не плоскую форму `{"error": "…"}`, показанную ниже.

## Формат API key {#api-key-format}

Новые API keys, созданные в Console, имеют такой формат:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Компонент | Описание |
|-----------|-------------|
| `sk-` | Стандартный префикс "secret key" |
| `xxxx...` | 64 шестнадцатеричных символа, сгенерированных из 32 случайных байтов |

Устаревшие ключи `sk-sb-...` остаются рабочими, пока не истекут или не будут отозваны. Клиенты должны рассматривать ключи как непрозрачные строки
вместо того, чтобы отклонять credentials на основании их префикса или длины.

::: warning
Никогда не раскрывайте свой API key в client-side code, public repositories или logs. Относитесь к нему как к паролю.
:::

## Создание API keys {#create-api-keys}

### Через Console {#via-console}

1. Войдите в [SandBase Console](https://www.sandbase.ai/console)
2. Откройте **Developer → API Keys**
3. Нажмите **New key**
4. Дайте ключу описательное имя (например, "Production Backend", "Development")
5. Сразу скопируйте ключ — он больше не будет показан

### Свойства ключа {#key-properties}

| Свойство | Описание |
|----------|-------------|
| Name | Читаемая человеком метка для идентификации |
| Organization | Организация, которой принадлежит этот ключ |
| Enabled | Активен ли ключ |
| Spending Limit | Необязательный лимит расходов для каждого ключа |
| Expires At | Необязательная дата истечения |
| Created At | Когда ключ был создан |

Стандартные ключи, созданные в Console, используют доступ на уровне организации к документированному публичному API. Credentials, выданные SandBase, такие как CLI Login keys, могут иметь ограниченный scope. Console не показывает пользовательски выбранные scopes для стандартных ключей.

## Жизненный цикл ключа {#key-lifecycle}

### Ротация {#rotation}

Чтобы выполнить ротацию ключа:

1. Создайте новый ключ в Console
2. Обновите приложение, чтобы оно использовало новый ключ
3. Убедитесь, что новый ключ работает в production
4. Отзовите старый ключ

::: tip
Всегда создавайте новый ключ до отзыва старого, чтобы избежать простоя.
:::

### Отзыв {#revocation}

Отозванные ключи не могут аутентифицировать новые запросы. API возвращает `401 Unauthorized` с сообщением:

```json
{"error":"API key has been revoked"}
```

### Истечение срока действия {#expiration}

У ключей может быть необязательная дата истечения. Для просроченных ключей возвращается `401 Unauthorized` с сообщением:

```json
{"error":"API key has expired"}
```

## Требования к аутентификации конечных точек {#endpoint-authentication-requirements}

| Конечная точка | Метод аутентификации | Описание |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI-compatible Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Resource платформы Agents |

SandBase Console использует отдельный поток browser authentication. Его внутренние запросы не являются поддерживаемыми публичными
конечными точками и не должны использоваться интеграциями.

## Изоляция организации {#organization-isolation}

API keys привязаны к организации. Когда вы аутентифицируетесь с помощью ключа:

- Вы можете получать доступ только к ресурсам, принадлежащим вашей организации
- Использование и billing отслеживаются по организациям

## Ответы об ошибках {#error-responses}

| HTTP Status | Сообщение | Причина |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Ключ не предоставлен |
| 401 | `invalid API key` | Ключ не найден в базе данных |
| 401 | `API key has been revoked` | Ключ был отключён |
| 401 | `API key has expired` | Срок действия ключа истёк |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Достигнут spending limit на уровне ключа; проверьте документированный error contract конечной точки |
| 403 | `API key is not authorized for this endpoint` | Scoped key использован на конечной точке вне его scope |

Эти сообщения приходят в плоском теле `{"error":"<message>"}`, кроме ошибок `403` scope. На model и account
конечных точках они используют `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
на resource платформы Agents они используют [Agents error envelope](/api-reference/errors#agents-platform-errors) с
`code` `insufficient_scope`.
## Лучшие практики безопасности {#security-best-practices}

### Делайте {#do}

- **Храните ключи в переменных окружения** — Никогда не встраивайте ключи в исходный код
- **Используйте отдельные ключи для каждого окружения** — Разные ключи для dev, staging, production
- **Устанавливайте даты истечения срока действия** — Выберите интервал ротации, подходящий для вашей политики безопасности
- **Отслеживайте использование** — Проверяйте Console на наличие неожиданной активности
- **Используйте стандартные ключи только для рабочих нагрузок, которым нужен публичный доступ к API** — Храните учетные данные CLI Login с ограниченным доступом в их управляемом потоке

### Не делайте {#don-t}

- **Не коммитьте ключи в систему контроля версий** — Добавьте `.env` в `.gitignore`
- **Не делитесь одним ключом между несвязанными приложениями** — Отдельные ключи упрощают ротацию и реагирование на инциденты
- **Не раскрывайте ключи в клиентском коде** — Всегда проксируйте через ваш backend
- **Не логируйте API keys** — Маскируйте ключи в логах приложения

### Пример переменной окружения {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## Ограничение частоты по ключу {#rate-limiting-by-key}

Лимиты запросов устанавливаются для каждой organization на уровне ее account и общие для всех ее API keys, поэтому создание большего
количества keys их не увеличивает. API не отправляет заголовки с оставшейся квотой.

См. [Ограничение частоты](/guides/rate-limiting) для подробностей о лимитах и обработке ответов 429.
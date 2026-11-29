---
i18nSource: 1ca587f67952664e
title: Uwierzytelnianie API
description: Uwierzytelniaj API SandBase za pomocą tokenów Bearer i obsługiwanych nagłówków klucza API zgodnych z protokołem.
---

# Uwierzytelnianie {#authentication}

SandBase używa kluczy API do uwierzytelniania publicznych żądań API. Ta strona opisuje obsługiwane metody integracji i
praktyki zarządzania kluczami. Uwierzytelnianie Console i jego wewnętrzne API nie są częścią publicznego kontraktu API.

## Metody uwierzytelniania {#authentication-methods}

Standardowe endpointy SandBase `/v1/*` wymagają tokenu Bearer. Operacje zgodne z Anthropic Messages i Google Gemini akceptują również natywne lokalizacje klucza API zgodne z SDK.

### Token Bearer {#bearer-token}

Dołącz klucz w nagłówku `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

To standardowa metoda używana przez SDK zgodne z OpenAI.

### Anthropic Messages: nagłówek x-api-key {#anthropic-messages-x-api-key-header}

Dołącz klucz w nagłówku `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Ten nagłówek jest obsługiwany tylko przez `POST /v1/messages`. Inne publiczne endpointy nie odczytują go; użyj
uwierzytelniania Bearer dla Chat Completions, `/v1/run` oraz API zasobów.

### Priorytet {#priority}

Tylko dla `POST /v1/messages`, `x-api-key` ma priorytet, gdy obecne są oba nagłówki.

### Klucze API zgodne z Google Gemini {#google-gemini-compatible-api-keys}

Operacje Gemini GenerateContent i Interactions akceptują `x-goog-api-key`, `Authorization: Bearer …` lub parametr zapytania `key`, w tej kolejności priorytetu. Preferuj nagłówek, ponieważ poświadczenia w query string mogą pojawić się w logach i historii przeglądarki. Zobacz [Google Gemini](/api-reference/gemini-generate-content) i [Gemini Interactions](/api-reference/gemini-interactions), aby poznać obsługiwane ścieżki.

### Logika ekstrakcji {#extraction-logic}

Standardowe endpointy odczytują tylko `Authorization: Bearer <key>`. Middleware Anthropic Messages najpierw odczytuje `x-api-key`,
a następnie przechodzi do nagłówka Bearer. Zasoby platformy Agents akceptują `Authorization: Bearer` lub
`X-API-Key` (zobacz poniżej). [Webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) również akceptuje oba
nagłówki i używa nagłówka Bearer, gdy obecne są oba. Brak obsługiwanych poświadczeń zwraca `401 Unauthorized`.

### Zasoby platformy Agents {#agents-platform-resources}

`/v1/agents*` (w tym `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
oraz `/v1/skills*` akceptują klucz w obu nagłówkach:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Jeśli wysłane są zarówno `Authorization: Bearer`, jak i `X-API-Key`, muszą zawierać ten sam klucz; różne wartości zwracają `401 unauthorized`. Powtórzenie któregokolwiek nagłówka również zwraca 401.
- `OpenAI-Beta` jest opcjonalny. Jeśli jest obecny, musi mieć wartość `agents=v1`.
- Żądania odczytu wymagają uprawnienia `agents.read`, a zapisy `agents.write`. Standardowe klucze utworzone w Console mają oba. Klucze o ograniczonym zakresie wydane przez SandBase, takie jak klucze CLI Login, zwracają `403 insufficient_scope`.
- `402 spending_limit_exceeded` oznacza, że limit wydatków klucza lub saldo organizacji zostało wyczerpane.
- Błędy używają [koperty błędów Agents](/api-reference/errors#agents-platform-errors), a nie płaskiej formy `{"error": "…"}` pokazanej poniżej.

## Format klucza API {#api-key-format}

Nowe klucze API utworzone w Console mają ten format:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Składnik | Opis |
|-----------|-------------|
| `sk-` | Standardowy prefiks „secret key” |
| `xxxx...` | 64 znaki szesnastkowe wygenerowane z 32 losowych bajtów |

Starsze klucze `sk-sb-...` pozostają użyteczne do czasu wygaśnięcia lub unieważnienia. Klienci powinni traktować klucze jako nieprzezroczyste ciągi znaków
zamiast odrzucać poświadczenie na podstawie jego prefiksu lub długości.

::: warning
Nigdy nie ujawniaj swojego klucza API w kodzie po stronie klienta, publicznych repozytoriach ani logach. Traktuj go jak hasło.
:::

## Tworzenie kluczy API {#create-api-keys}

### Przez Console {#via-console}

1. Zaloguj się do [SandBase Console](https://www.sandbase.ai/console)
2. Otwórz **Developer → API Keys**
3. Kliknij **New key**
4. Nadaj kluczowi opisową nazwę (np. „Production Backend”, „Development”)
5. Skopiuj klucz natychmiast — nie zostanie pokazany ponownie

### Właściwości klucza {#key-properties}

| Właściwość | Opis |
|----------|-------------|
| Name | Czytelna etykieta do identyfikacji |
| Organization | Organizacja, do której należy ten klucz |
| Enabled | Czy klucz jest aktywny |
| Spending Limit | Opcjonalny limit wydatków dla pojedynczego klucza |
| Expires At | Opcjonalna data wygaśnięcia |
| Created At | Kiedy klucz został utworzony |

Standardowe klucze utworzone w Console używają dostępu na poziomie organizacji do udokumentowanego publicznego API. Poświadczenia wydane przez SandBase, takie jak klucze CLI Login, mogą mieć ograniczony zakres. Console nie udostępnia zakresów wybieranych przez użytkownika dla standardowych kluczy.

## Cykl życia klucza {#key-lifecycle}

### Rotacja {#rotation}

Aby zrotować klucz:

1. Utwórz nowy klucz w Console
2. Zaktualizuj aplikację, aby używała nowego klucza
3. Sprawdź, czy nowy klucz działa w produkcji
4. Unieważnij stary klucz

::: tip
Zawsze twórz nowy klucz przed unieważnieniem starego, aby uniknąć przestoju.
:::

### Unieważnienie {#revocation}

Unieważnione klucze nie mogą uwierzytelniać nowych żądań. API zwraca `401 Unauthorized` z komunikatem:

```json
{"error":"API key has been revoked"}
```

### Wygaśnięcie {#expiration}

Klucze mogą opcjonalnie mieć datę wygaśnięcia. Wygasłe klucze zwracają `401 Unauthorized` z komunikatem:

```json
{"error":"API key has expired"}
```

## Wymagania uwierzytelniania endpointów {#endpoint-authentication-requirements}

| Endpoint | Metoda auth | Opis |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | Klucz API (Bearer) | Chat Completions |
| `POST /v1/responses` | Klucz API (Bearer) | Responses API zgodne z OpenAI |
| `POST /v1/messages` | Klucz API (Bearer lub x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | Klucz API (x-goog-api-key, Bearer lub query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | Klucz API (x-goog-api-key, Bearer lub query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | Klucz API (Bearer lub X-API-Key) | Zasoby platformy Agents |

SandBase Console używa oddzielnego przepływu uwierzytelniania w przeglądarce. Jego wewnętrzne żądania nie są obsługiwanymi publicznymi
endpointami i nie mogą być używane przez integracje.

## Izolacja organizacji {#organization-isolation}

Klucze API są przypisane do organizacji. Gdy uwierzytelniasz się za pomocą klucza:

- Możesz uzyskać dostęp tylko do zasobów należących do Twojej organizacji
- Użycie i rozliczenia są śledzone per organizacja

## Odpowiedzi błędów {#error-responses}

| Status HTTP | Komunikat | Przyczyna |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Nie podano klucza |
| 401 | `invalid API key` | Klucz nie został znaleziony w bazie danych |
| 401 | `API key has been revoked` | Klucz został wyłączony |
| 401 | `API key has expired` | Klucz przekroczył datę wygaśnięcia |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Osiągnięto limit wydatków dla klucza; sprawdź udokumentowany kontrakt błędów endpointu |
| 403 | `API key is not authorized for this endpoint` | Użyto klucza o ograniczonym zakresie na endpointcie poza jego zakresem |

Te komunikaty pojawiają się w płaskim body `{"error":"<message>"}`, z wyjątkiem błędów zakresu `403`. Na endpointach modelu i konta
używają one `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
na zasobach platformy Agents używają [koperty błędów Agents](/api-reference/errors#agents-platform-errors) z
`code` `insufficient_scope`.
## Najlepsze praktyki bezpieczeństwa {#security-best-practices}

### Rób {#do}

- **Przechowuj klucze w zmiennych środowiskowych** — Nigdy nie hardkoduj kluczy w kodzie źródłowym
- **Używaj oddzielnych kluczy dla każdego środowiska** — Inne klucze dla dev, staging, production
- **Ustaw daty wygaśnięcia** — Wybierz interwał rotacji odpowiedni dla Twojej polityki bezpieczeństwa
- **Monitoruj użycie** — Sprawdzaj Console pod kątem nieoczekiwanej aktywności
- **Używaj standardowych kluczy tylko dla obciążeń, które potrzebują publicznego dostępu do API** — Trzymaj poświadczenia CLI Login o zakresie w ich zarządzanym przepływie

### Nie rób {#don-t}

- **Nie commituj kluczy do kontroli wersji** — Dodaj `.env` do `.gitignore`
- **Nie udostępniaj jednego klucza między niepowiązanymi aplikacjami** — Oddzielne klucze ułatwiają rotację i reagowanie na incydenty
- **Nie ujawniaj kluczy w kodzie po stronie klienta** — Zawsze przekierowuj przez swój backend
- **Nie loguj kluczy API** — Redaguj klucze w logach aplikacji

### Przykład zmiennej środowiskowej {#environment-variable-example}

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

## Ograniczanie liczby żądań według klucza {#rate-limiting-by-key}

Limity żądań są ustawiane dla każdej organizacji na podstawie jej poziomu konta i są współdzielone przez wszystkie jej klucze API, więc tworzenie większej liczby
kluczy ich nie zwiększa. API nie wysyła nagłówków z pozostałym limitem kwoty.

Zobacz [Ograniczanie liczby żądań](/guides/rate-limiting), aby uzyskać szczegóły dotyczące limitów i obsługi odpowiedzi 429.
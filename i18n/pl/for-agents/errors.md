---
i18nSource: 5a1c3cd4c6fe37bc
title: Przewodnik po błędach czytelny dla AI
description: Obsługuj błędy API SandBase według rodziny endpointów, statusu HTTP, bezpieczeństwa ponawiania i udokumentowanego kształtu odpowiedzi.
---

# Obsługa błędów dla klientów AI {#error-handling-for-ai-clients}

SandBase nie udostępnia jednego uniwersalnego schematu błędów. Najpierw rozgałęź się według statusu HTTP, a następnie parsuj kształt odpowiedzi
udokumentowany dla danej rodziny endpointów. Nie zakładaj, że każda odpowiedź zawiera `code`, `param`, `request_id` ani
określony ciąg komunikatu.

## Publiczne kształty odpowiedzi {#public-response-shapes}

Middleware `/v1/*` Core oraz kilka endpointów modeli lub zasobów zwracają płaski błąd:

```json
{"error":"organization rate limit exceeded"}
```

Zasoby platformy Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) zwracają obiekt w stylu OpenAI ze stabilnym `code`. Zobacz [Błędy platformy Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Bramy zgodne z OpenAI zachowują zgodny z OpenAI envelope. `POST /v1/messages` zachowuje
zgodny z Anthropic envelope:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Obsługa statusów HTTP {#http-status-handling}

| Status | Znaczenie | Działanie klienta |
|---|---|---|
| `400` | Nieprawidłowe dane wejściowe lub nieobsługiwany parametr | Popraw żądanie, używając wybranego endpointu i schematu modelu. |
| `401` | Brakujące, nieprawidłowe, unieważnione lub wygasłe poświadczenie | Zastąp lub obróć poświadczenie; nie ponawiaj bez zmian. |
| `402` | Żądania nie można sfinansować albo osiągnięto limit wydatków | Rozwiąż problemy z rozliczeniami lub limitami klucza przed ponowieniem. |
| `403` | Poświadczenie nie ma uprawnień albo warstwa zgodności mapuje błąd wydatków na 403 | Sprawdź udokumentowany envelope i użyj autoryzowanego klucza. |
| `404` | Model lub zasób nie został znaleziony | Zweryfikuj bieżącą nazwę modelu lub ID zasobu. |
| `409` | Konflikt stanu zasobu | Odczytaj najnowszy stan zasobu, zanim zdecydujesz, czy ponowienie jest bezpieczne. |
| `429` | Limit żądań organizacji na minutę lub limit współbieżności | Ponów z ograniczonym wykładniczym backoffem i jitterem. |
| `500`, `502`, `503`, `504` | Przejściowa awaria SandBase lub upstream | Ponawiaj tylko wtedy, gdy operację można bezpiecznie powtórzyć. |

## Komunikaty uwierzytelniania i limitu szybkości {#authentication-and-rate-limit-messages}

Udokumentowane komunikaty uwierzytelniania obejmują:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Klucz z zakresem użyty poza swoim zakresem zwraca `403` z zagnieżdżonym body zamiast tego: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Zasoby platformy Agents zwracają ten sam `code` we własnym envelope.

Komunikat limitu szybkości LLM to `organization rate limit exceeded` (limit żądań organizacji na minutę,
współdzielony przez wszystkie jej klucze API). Limity obrazów i darmowego modelu (`:free`) zwracają komunikat, który podaje nazwę limitu i
doładowanie, które go podnosi. Odpowiedź `429` obecnie nie zawiera nagłówków `Retry-After` ani `X-RateLimit-*`. Domyślne
wartości zależą od poziomu konta; zobacz [Limity szybkości](/guides/rate-limiting#default-limits-by-account-level) oraz
[Limity współbieżności](/guides/concurrency-limits#default-limits).

## Wyszukiwanie modelu i zasobu {#model-and-resource-lookup}

Użyj `GET /v1/models`, aby odkryć włączone ID modeli, oraz `GET /v1/models/{id_or_name}`, aby sprawdzić model przed
wykonaniem. Traktuj ID zasobu jako nieprzezroczyste i weryfikuj je za pomocą odpowiedniej operacji list lub get. Nie konstruuj
innego URL do polling na podstawie prefiksu ID.

## Algorytm ponawiania {#retry-algorithm}

Użyj ograniczonego wykładniczego backoffu z jitterem:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Stosuj te zasady:

- ponów `429` po opóźnieniu obliczonym po stronie klienta;
- ponawiaj przejściowe odpowiedzi `5xx` tylko niewielką, ograniczoną liczbę razy;
- nie ponawiaj niezmienionego żądania `400`, `401`, `402`, `403` ani `404`;
- sprawdź idempotencję przed powtórzeniem jakiegokolwiek żądania create, trigger lub external-action;
- zachowaj częściowy wynik, gdy stream zawiedzie, i zdecyduj, czy kontynuowanie lub restart jest bezpieczne;
- pokaż końcowy status HTTP i zanonimizowany błąd specyficzny dla endpointu wywołującemu.

## Błędy platformy Agents {#agents-platform-errors}

Agents, Sessions, Skills, połączenia MCP i Secrets zwracają jeden envelope. Dla większości kodów `message` jest stałym, bezpiecznym zdaniem; `invalid_request` może zawierać krótkie wyjaśnienie, na przykład który kształt danych wejściowych lub opcja nie jest obsługiwana. Rozgałęziaj się według `code`, a nie według `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` ma wartość `authentication_error` dla 401, `server_error` dla 5xx, a w pozostałych przypadkach `invalid_request_error`.

| HTTP | `code` | Znaczenie | Co zrobić |
|---|---|---|---|
| 400 | `invalid_request` | Nieprawidłowe lub nieznane pola, nieudana walidacja albo nieobsługiwana opcja | Popraw żądanie; nie ponawiaj bez zmian |
| 400 | `skill_not_found` | Odwołany Skill lub wersja nie jest dostępna | Popraw `skills` Agenta |
| 401 | `unauthorized` | Brakujące, nieprawidłowe lub sprzeczne nagłówki klucza API | Sprawdź `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Wyczerpano limit wydatków klucza lub saldo organizacji | Dodaj środki lub podnieś limit |
| 403 | `insufficient_scope` | Klucz ma zakres i nie może używać zasobów Agents | Użyj standardowego klucza utworzonego w Console |
| 403 | `org_disabled` | Organizacja nie ma uprawnień do uruchamiania Agents | Skontaktuj się z pomocą techniczną |
| 404 | `not_found` | Zasób nie istnieje w Twojej organizacji | Sprawdź ID |
| 409 | `conflict` | Nieaktualny `row_version`, stan, który nie pozwala na zmianę, albo `Idempotency-Key` użyty ponownie z innym body | Odczytaj zasób ponownie, a potem zdecyduj |
| 409 | `session_input_pending` | Wcześniejsze dane wejściowe są nadal dostarczane | Poczekaj; nie wysyłaj ponownie z nowym kluczem |
| 409 | `session_input_expired` | Czas przyjęcia danych wejściowych wygasł | Sprawdź historię przed ponownym wysłaniem |
| 409 | `session_environment_unavailable` | Środowisko wykonawcze jest niedostępne | Poczekaj lub utwórz nową Session |
| 413 | `request_too_large` | Body żądania albo zamrożona z niego konfiguracja Session przekracza limit rozmiaru | Wyślij mniejsze body; nie ponawiaj bez zmian |
| 429 | `quota_exceeded` | Przekroczono quota Agents | Spróbuj ponownie później |
| 502 | `executor_rejected`, `executor_contract_error` | Warstwa wykonawcza odrzuciła żądanie albo odpowiedziała nieoczekiwanie | Sprawdź konfigurację Agenta, a następnie ponów |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Zależność jest tymczasowo niedostępna | Ponów z backoffem i tym samym `Idempotency-Key` |

`skill_runtime_incompatible` może również wystąpić; jest zwracany jako 503 z komunikatem `internal error`.

## Błędy streamingu {#streaming-failures}

Po rozpoczęciu odpowiedzi streamingowej awaria może pojawić się w formacie streamu protokołu zamiast jako nowy
status HTTP. Traktuj stream jako niekompletny, zamknij go, zachowaj wszelką częściową treść potrzebną aplikacji i
ponawiaj tylko wtedy, gdy żądanie można bezpiecznie powtórzyć.

## Zobacz także {#see-also}

- [Kody błędów](/api-reference/errors) — publiczne formaty odpowiedzi i typowe statusy HTTP
- [Limity szybkości](/guides/rate-limiting) — obsługa 429 i wygładzanie żądań
- [Błędy i ponawianie](/guides/error-handling) — wzorce implementacyjne
- [Uwierzytelnianie](/api-reference/authentication) — obsługiwane poświadczenia i cykl życia klucza
---
i18nSource: 71b2b38016497f33
title: Błędy API
description: Obsługuj błędy API SandBase według statusu HTTP, rodziny endpointów, udokumentowanego kształtu odpowiedzi i bezpieczeństwa ponawiania.
---

# Błędy API {#api-errors}

SandBase używa standardowych kodów statusu HTTP, ale nie udostępnia jednego uniwersalnego formatu błędu. Najpierw rozgałęź się na podstawie statusu HTTP, a następnie sparsuj schemat odpowiedzi udokumentowany dla wywołanego endpointu. Nie wymagaj, aby każdy błąd zawierał `code`, `param`, `message` lub `request_id`.

## Kształty odpowiedzi {#response-shapes}

Podstawowe middleware i kilka endpointów `/v1/*` zwracają płaski błąd:

```json
{"error":"organization rate limit exceeded"}
```

Zasoby platformy Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) zwracają obiekt w stylu OpenAI ze stabilnym `code`. Zobacz [Błędy platformy Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API (`/events/webhooks*`) zwraca `{"code":<http status>,"message":"..."}`. Zobacz [Webhooks](/api-reference/webhooks#authentication-and-errors).

Endpointy zgodne z OpenAI zachowują zgodny z OpenAI envelope. `POST /v1/messages` zachowuje zgodny z Anthropic envelope:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Użyj [specyfikacji OpenAPI](/openapi.yaml), aby poznać dokładne kody statusu i schematy dla publicznej operacji.

## Obsługa statusów HTTP {#http-status-handling}

| Status | Typowe znaczenie | Działanie klienta |
|---|---|---|
| `400` | Nieprawidłowe dane wejściowe lub nieobsługiwany parametr | Popraw żądanie, korzystając z endpointu i schematu wybranego modelu. |
| `401` | Brakujące, nieprawidłowe, unieważnione lub wygasłe poświadczenie | Zastąp lub obróć poświadczenie; nie ponawiaj bez zmian. |
| `402` | Żądania nie można sfinansować lub osiągnięto limit wydatków | Rozwiąż problem z saldem lub limitem klucza przed ponowieniem. |
| `403` | Poświadczenie nie ma uprawnień albo endpoint zgodności mapuje błąd wydatków na 403 | Sprawdź envelope specyficzny dla endpointu i użyj autoryzowanego klucza. |
| `404` | Model lub zasób jest niedostępny dla wywołującego | Zweryfikuj bieżący ID modelu lub ID zasobu. |
| `409` | Konflikt stanu zasobu | Odczytaj najnowszy stan, zanim zdecydujesz, czy ponowienie jest bezpieczne. |
| `422` | Semantycznie nieprawidłowe dane wejściowe zasobu | Popraw udokumentowane wartości pól. |
| `429` | Limit żądań na minutę dla organizacji lub limit współbieżności | Ponów z ograniczonym backoffem i jitterem, gdy operację można bezpiecznie powtórzyć. |
| `500`, `502`, `503`, `504` | Awaria SandBase lub upstream | Ponów tylko wtedy, gdy operację można bezpiecznie powtórzyć. |

Nie każdy endpoint dokumentuje każdy status w tej tabeli. Mapowanie odpowiedzi OpenAPI dla operacji jest nadrzędne.

## Błędy uwierzytelniania {#authentication-errors}

Udokumentowane komunikaty uwierzytelniania obejmują:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Klucz z zakresem użyty poza swoim zakresem zwraca zamiast tego `403` z zagnieżdżonym body: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Zasoby platformy Agents zwracają ten sam `code` we własnym envelope.

Użyj `Authorization: Bearer $SANDBASE_API_KEY` dla standardowych endpointów. `POST /v1/messages` akceptuje również `x-api-key`; endpointy zgodne z protokołem Google dokumentują własne obsługiwane nagłówki kluczy.

Unieważnionego klucza nie można ponownie włączyć. Utwórz zastępczy, zaktualizuj aplikację korzystającą z klucza, zweryfikuj ją, a następnie usuń wszelkie pozostałe odwołania do starego klucza.

## Limity szybkości {#rate-limits}

`organization rate limit exceeded` (`429`) oznacza, że Twoja organizacja osiągnęła limit żądań LLM na minutę, współdzielony przez wszystkie jej klucze API. Domyślna wartość zależy od poziomu konta; limit ustawiony przez SandBase dla Twojej organizacji zastępuje go. Żądania obrazów i modeli darmowych (`:free`) mają własne limity na minutę; ich komunikat `429` zaczyna się od `Image rate limit reached` lub `Free model rate limit reached` i podaje nazwę limitu oraz doładowanie, które go podnosi. Endpointy zgodne z protokołem zwracają te błędy we własnym envelope. Zobacz [Limity szybkości](/guides/rate-limiting#default-limits-by-account-level), aby poznać wartości liczbowe.

Jeśli odpowiedź zawiera `Retry-After`, zastosuj się do niego. W przeciwnym razie użyj ograniczonego wykładniczego backoffu z jitterem. Zobacz [Limity szybkości](/guides/rate-limiting), aby poznać wzorce wygładzania żądań.

Zgłoszenia zadań mają dwa dodatkowe sprawdzenia. `organization concurrency limit exceeded` (`429`) oznacza, że Twoja organizacja ma już tyle zadań w toku, ile pozwala poziom konta; limit znika, gdy zakończy się uruchomione zadanie. Na poziomach Bronze i Silver dotyczy to każdego typu modelu w `POST /v1/run` i `/v1/api/*`, a także zgłoszeń wideo na innych endpointach. Na poziomach Gold i Platinum liczone są tylko zadania wideo. `insufficient credit for estimated video cost` (`402`) oznacza, że szacowany koszt jest większy niż Twoje saldo plus linia kredytowa; doładuj konto przed ponowieniem. Zobacz [Limity współbieżności](/guides/concurrency-limits).

## Bezpieczeństwo ponawiania {#retry-safety}

Użyj tej kolejności decyzji:

1. Ustal, czy operacja już wywołała zewnętrznie widoczny efekt.
2. Nie ponawiaj niezmienionego żądania `400`, `401`, `402`, `403`, `404` lub `422`.
3. Dla `409` odczytaj bieżący stan zasobu przed ponowieniem.
4. Ponawiaj `429` i przejściowe odpowiedzi `5xx` tylko niewielką, ograniczoną liczbę razy.
5. Przed powtórzeniem żądania tworzenia, wyzwalania, przesyłania lub akcji zewnętrznej potwierdź, że operacja jest idempotentna albo że Twoja aplikacja potrafi skorygować duplikaty.

Odpowiednie opóźnienie to:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Błędy platformy Agents {#agents-platform-errors}

Agents, Sessions, Skills, połączenia MCP i Secrets zwracają jedno opakowanie. Dla większości kodów `message` jest stałym, bezpiecznym zdaniem; `invalid_request` może zawierać krótkie wyjaśnienie, na przykład jaki kształt danych wejściowych lub opcja nie są obsługiwane. Rozgałęziaj logikę na podstawie `code`, a nie `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` ma wartość `authentication_error` dla 401, `server_error` dla 5xx, a w pozostałych przypadkach `invalid_request_error`.

| HTTP | `code` | Znaczenie | Co zrobić |
|---|---|---|---|
| 400 | `invalid_request` | Nieprawidłowo sformatowane lub nieznane pola, nieudana walidacja albo nieobsługiwana opcja | Popraw żądanie; nie ponawiaj bez zmian |
| 400 | `skill_not_found` | Odwołany Skill lub wersja jest niedostępna | Popraw `skills` Agent'a |
| 401 | `unauthorized` | Brakujące, nieprawidłowe lub sprzeczne nagłówki klucza API | Sprawdź `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Osiągnięto limit wydatków klucza lub wyczerpano saldo organizacji | Dodaj środki lub podnieś limit |
| 403 | `insufficient_scope` | Klucz ma ograniczony zakres i nie może używać zasobów Agents | Użyj standardowego klucza utworzonego w Console |
| 403 | `org_disabled` | Organizacja nie ma uprawnień do uruchamiania Agents | Skontaktuj się z pomocą techniczną |
| 404 | `not_found` | Zasób nie istnieje w Twojej organizacji | Sprawdź ID |
| 409 | `conflict` | Nieaktualny `row_version`, stan, który nie pozwala na zmianę, albo ponownie użyty `Idempotency-Key` z innym body | Odczytaj zasób ponownie, a potem zdecyduj |
| 409 | `session_input_pending` | Wcześniejsze dane wejściowe są nadal dostarczane | Poczekaj; nie wysyłaj ponownie z nowym kluczem |
| 409 | `session_input_expired` | Czas przyjęcia danych wejściowych wygasł | Sprawdź historię przed ponowną wysyłką |
| 409 | `session_environment_unavailable` | Środowisko wykonawcze jest niedostępne | Poczekaj lub utwórz nową Session |
| 413 | `request_too_large` | Treść żądania albo zamrożona na jej podstawie konfiguracja Session przekracza limit rozmiaru | Wyślij mniejsze body; nie ponawiaj bez zmian |
| 429 | `quota_exceeded` | Przekroczono limit Agents | Spróbuj ponownie później |
| 502 | `executor_rejected`, `executor_contract_error` | Warstwa wykonawcza odrzuciła żądanie albo odpowiedziała nieoczekiwanie | Sprawdź konfigurację Agent, a potem spróbuj ponownie |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Zależność jest tymczasowo niedostępna | Spróbuj ponownie z backoffem i tym samym `Idempotency-Key` |

`skill_runtime_incompatible` może również wystąpić; jest zwracany jako 503 z komunikatem `internal error`.

## Błędy strumieniowania {#streaming-failures}

Po rozpoczęciu strumienia błąd może pojawić się w formacie strumienia tego protokołu zamiast jako nowa odpowiedź HTTP. Traktuj strumień jako niekompletny, zachowaj wszelkie częściowe dane wyjściowe potrzebne Twojej aplikacji i ponawiaj tylko wtedy, gdy ponowne wygenerowanie żądania jest bezpieczne. Nie zakładaj, że każdy dostawca emituje ten sam zdarzenie końcowe lub powód zakończenia.

## Debugowanie operacyjne {#operational-debugging}

Zapisuj endpoint, status HTTP, wybrany model lub ID zasobu, znacznik czasu oraz każdy bezpieczny identyfikator żądania zwrócony przez serwer. Nigdy nie loguj nagłówków autoryzacji, kluczy API, wartości poświadczeń ani wrażliwej treści promptu.

Użyj [Developer → Activities](https://www.sandbase.ai/console/activities), aby sprawdzić historię żądań organizacji. Zgłaszając trwałą awarię, dołącz zanonimizowane metadane żądania i najmniejsze odtwarzalne żądanie.

## Zobacz także {#see-also}

- [Uwierzytelnianie](/api-reference/authentication)
- [Błędy i ponawianie prób](/guides/error-handling)
- [Limity szybkości](/guides/rate-limiting)
- [Przewodnik po błędach czytelny dla AI](/for-agents/errors)
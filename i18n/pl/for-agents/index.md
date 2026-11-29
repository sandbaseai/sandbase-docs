---
i18nSource: eadadb3edba4094d
title: Dokumentacja czytelna dla AI
description: Wszystko, czego agent AI potrzebuje, aby odkryć i używać API SandBase — podsumowanie na jednej stronie.
---

# Przegląd API przyjazny dla AI {#ai-friendly-api-overview}

::: info Kontrakt sesji
Sesja (`ses_*`) uruchamia jedną zapisaną wersję Agent; twórz ją bezpośrednio przez `POST /v1/agents/sessions`. Instancje w czasie działania pozostają wewnętrzne i nigdy nie są zwracane.
:::

> Zwięzła dokumentacja zarówno dla ludzi, jak i agentów AI. Wersje tekstowe zoptymalizowane pod kątem ingestii przez LLM znajdziesz w [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Czym jest SandBase? {#what-is-sandbase}

SandBase to platforma infrastruktury dla agentów AI. Jeden klucz API może uzyskiwać dostęp do włączonych Models i API w obszarach języka, obrazu, wideo, audio, wyszukiwania i danych, a także do przepływów pracy Agent. Odkryj aktualny katalog zamiast polegać na stałej liczbie.

## Bazowy URL API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Uwierzytelnianie {#authentication}

Wszystkie żądania wymagają tokenu Bearer:

```
Authorization: Bearer sk-YOUR_KEY
```

Swój klucz uzyskasz w [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Szybki przykład {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Podstawowe API {#core-apis}

| Method | Route | Description |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | Chat zgodny z OpenAI; opcjonalne możliwości zależą od wybranego modelu |
| `POST` | `/v1/messages` | API wiadomości zgodne z Anthropic |
| `POST` | `/v1/run` | Prześlij generowanie modelu z użyciem jego schematu specyficznego dla modelu |
| `GET` | `/v1/run/{id}` | Sprawdzaj okresowo status asynchronicznego generowania i pobieraj wyniki |
| `GET` | `/v1/models` | Wyświetl listę włączonych modeli logicznych; domyślnie typu LLM |
| `GET` | `/v1/models/{id_or_name}` | Pobierz szczegóły modelu, schemat, możliwości i ceny |
| `GET` | `/v1/tasks/{task_id}/cost` | Pobierz koszt i użycie zadania |

## Dodatkowe grupy API {#additional-api-groups}

Poza podstawowymi API generowania, SandBase udostępnia API do zarządzania cyklem życia Agent. Zobacz [AI API Guide](./full), aby poznać typowe przepływy pracy, oraz [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml), aby zobaczyć pełny kontrakt.

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Tworzenie i wersjonowanie zapisanych definicji Agent |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Uruchamianie Agent, wysyłanie danych wejściowych i strumieniowanie zdarzeń na żywo |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Wersjonowane pakiety instrukcji, które montują Agent |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Zdalne narzędzia MCP HTTPS i ich tokeny Bearer tylko do zapisu |

Zasoby platformy Agents akceptują `Authorization: Bearer` lub `X-API-Key` i w przypadku błędu zwracają `{"error":{"type","code","param","message"}}`.

## Model cenowy {#pricing-model}

Płać za użycie. Ceny są specyficzne dla modelu i mogą zmieniać się niezależnie od tej strony:

- **Ceny modelu**: odczytaj aktualną formułę i jednostki wybranego modelu z `model_card`
- **Ceny tokenów**: mogą obejmować składniki wejściowe, wyjściowe, cache lub reasoning, jeśli dany model je deklaruje
- **Media i inne operacje**: mogą używać jednostek za żądanie, czas trwania, rozdzielczość lub innych jednostek specyficznych dla modelu
- **API danych** (search, social, scraping, e-commerce, finance): każda organizacja otrzymuje 100 darmowych wywołań dziennie UTC, współdzielonych między kwalifikującymi się API danych; po tym czasie wywołania są rozliczane za każde wywołanie, a nie blokowane. W MCP kwalifikujące się narzędzia pokazują `pricing.free_quota` w `sandbase_inspect`, a `sandbase_account` zwraca `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Zobacz [Daily free API calls](/guides/billing#daily-free-api-calls).

Odkryj bieżący model ID za pomocą `GET /v1/models`, a następnie sprawdź `GET /v1/models/{id_or_name}` przed wysłaniem żądania. Nie zakładaj, że ceny ani zniżki za cache są współdzielone między dostawcami.

Gdy operacja zwraca task ID, sprawdź zarejestrowany koszt:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Limity szybkości {#rate-limits}

Limity na minutę dla żądań LLM, image i free-model oraz limit współbieżności zależą od poziomu konta organizacji i są współdzielone przez wszystkie jej klucze API. Zobacz [Rate limits](/guides/rate-limiting#default-limits-by-account-level). Odpowiedź `429` nie zawiera nagłówków quota ani `Retry-After`; używaj ograniczonego wykładniczego backoff z jitter. Zobacz [Error Guide](./errors).

---

## Dalsza lektura {#further-reading}

- [AI API Guide](./full) — podstawowe przepływy pracy, kształty request/response i przykłady curl
- [Models & Pricing](./models) — bieżące odkrywanie modeli, ceny i wskazówki dotyczące możliwości
- [Error Guide](./errors) — udokumentowane kształty odpowiedzi, obsługa HTTP i bezpieczne ponawianie
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 czytelne maszynowo

## Wersje tekstowe (dla agentów AI) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Zwięzłe podsumowanie (~60 linii) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Rozszerzony przewodnik API ukierunkowany na AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Specyfikacja OpenAPI 3.1 czytelna maszynowo |
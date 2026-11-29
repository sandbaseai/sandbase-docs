---
i18nSource: 9b70935eb68b9dc1
title: Cennik i użycie
description: Sprawdź aktualne ceny modeli, przejrzyj koszty zadań i bezpiecznie zarządzaj rozliczeniami SandBase.
---

# Cennik i użycie {#pricing-and-usage}

SandBase korzysta z rozliczania pay-as-you-go. Dostępność modeli, formuły cenowe, mnożniki cache i opłaty zależne od możliwości mogą zmieniać się niezależnie, więc integracje powinny odczytywać bieżące metadane zamiast polegać na skopiowanych tabelach cen.

## Dzienne bezpłatne wywołania API {#daily-free-api-calls}

Każda organizacja otrzymuje 100 bezpłatnych wywołań API danych (wyszukiwanie, social, scraping, e-commerce, finanse) na dzień UTC. Limit jest współdzielony przez wszystkie kwalifikujące się API danych oraz wszystkie klucze organizacji i resetuje się o 00:00 UTC. LLMs i modele multimedialne nie kwalifikują się. Niektóre API danych również nie kwalifikują się: droższe lub wyceniane według formuły, takie jak niektóre endpointy batch, endpointy crawl, Xiaohongshu PGY oraz trasy Douyin Xingtu `kol-*`, są rozliczane od pierwszego wywołania. Aby sprawdzić narzędzie, uruchom `sandbase_inspect`: kwalifikujące się narzędzia mają `pricing.free_quota`, a narzędzia bez niego są zawsze rozliczane.

- Wywołania w ramach limitu nie są naliczane, a organizacja z zerowym saldem nadal może z nich korzystać.
- Po 100. wywołaniu kwalifikujące się wywołania nadal działają i są rozliczane za każde wywołanie według ceny pokazanej przez narzędzie. Nie są odrzucane ani ograniczane przez rate limit, ponieważ limit został wykorzystany.
- Niewykorzystane wywołania nie przechodzą na następny dzień.

W [SandBase MCP tools](/setup/) `sandbase_inspect` oznacza kwalifikujące się narzędzia za pomocą `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` zwraca dzisiejszy limit jako `free_api_quota` z
`daily_limit`, `used_today`, `remaining` i `resets_at`; `used_today` i `remaining` są pomijane, gdy liczba jest
tymczasowo niedostępna. Po rozliczeniu uruchomienia `sandbase_run` i `sandbase_run_get` raportują `free_quota_status`:
`free` (pokryte przez limit), `overage` (rozliczane po wykorzystaniu limitu) lub `degraded` (nie naliczane, ponieważ liczba limitu była niedostępna).

## Zarządzaj rozliczeniami w Console {#manage-billing-in-the-console}

Użyj **Developer → Billing**, aby wyświetlić saldo, kupić kredyty, skonfigurować automatyczne doładowanie, zrealizować kupony i zarządzać ustawieniami rozliczeń dostępnymi dla Twojej organizacji. Otwórz **Developer → Activities → Usage**, aby zobaczyć podsumowania żądań, tokenów i kosztów na poziomie organizacji.

::: info Public API boundary
Saldo, doładowanie, eksport rozliczeń oraz endpointy użycia w całej organizacji nie są obecnie częścią obsługiwanego publicznego API. Nie automatyzuj żądań sieciowych Console ani nie opieraj się na wewnętrznych trasach Console.
:::

## Odczytaj bieżące ceny modelu {#read-current-model-pricing}

Najpierw wykryj włączony model:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Następnie pobierz jego pełną kartę modelu:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Endpoint listy jest zoptymalizowany pod kątem wykrywania i celowo pomija szczegółowe ceny tokenów, cache i reasoning. Odczytaj szczegółowe ceny wybranego modelu z `model_card` w odpowiedzi szczegółowej. Nie istnieje uniwersalna formuła, która ma zastosowanie do każdego LLM, modelu multimedialnego, modelu embeddingów ani możliwości API.

## Sprawdź zarejestrowany koszt jednego zadania {#check-one-task-s-recorded-cost}

Gdy operacja zwraca ID zadania, zapytaj o jego rekord rozliczenia:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Odpowiedź rozróżnia bieżący `cost` od `estimated_cost` i informuje, czy rozliczenie jest ostateczne. Nie używaj `cost` do uzgadniania rozliczeń, dopóki `settled` nie ma wartości `true`. Rekordy zadań są operacyjnymi danymi wyszukiwania, a nie księgą rachunkową. Do uzgadniania i dłuższych zapisów używaj rekordów rozliczeń i eksportów CSV dostępnych w **Developer → Activities → Usage**.

## Praktyki kontroli kosztów {#cost-control-practices}

- Odczytaj bieżącą kartę modelu przed uruchomieniem nowego obciążenia.
- Sprawdź `capability_tags`, `supported_modes` i `unified_schema`; tańsze alternatywy są przydatne tylko wtedy, gdy obsługują wymagane zachowanie wejścia i wyjścia.
- Ogranicz niepotrzebny kontekst promptu i ustaw odpowiedni limit tokenów wyjściowych, gdy wybrany model to obsługuje.
- Traktuj cache jako zależny od modelu. Sprawdzaj kartę modelu i zwracane pola użycia zamiast zakładać zniżkę obowiązującą u całego dostawcy.
- Zapisuj ID zadań tylko na potrzeby wyszukiwania kosztu zadania; dla asynchronicznej pracy `/v1/run` zapisuj zwrócony nieprzezroczysty ID uruchomienia i odpytywanie `GET /v1/run/{id}` wykonuj tylko wtedy, gdy status to `pending` lub `running`.
- Korzystaj z kontroli wydatków dostępnych w Console dla swojej organizacji.

## Błędy płatności {#payment-errors}

Operacja API może zwrócić HTTP `402`, gdy organizacja nie może sfinansować żądania. Koperty błędów różnią się w zależności od powierzchni zgodności API, więc obsługuj status HTTP i udokumentowany obiekt błędu, zamiast dopasowywać jeden ciąg znaków komunikatu. Po rozwiązaniu kwestii rozliczeń w Console ponów próbę zgodnie z zasadami idempotencji i odzyskiwania dla danej operacji.

Przesyłki wideo są również sprawdzane pod kątem szacowanego kosztu przed rozpoczęciem. Jedno doładowanie w wysokości $10 lub więcej podnosi poziom konta, co pozwala uruchamiać więcej zadań jednocześnie i wysyłać więcej żądań na minutę. Zobacz [Concurrency limits](/guides/concurrency-limits) i [Rate limits](/guides/rate-limiting).

Zobacz [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost) oraz
[Errors](/api-reference/errors), aby poznać aktualne publiczne kontrakty.
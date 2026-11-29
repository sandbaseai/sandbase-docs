---
i18nSource: 7ac5e20719822439
title: Limity współbieżności
description: Ile zadań może uruchomić jednocześnie Twoja organizacja, jak limit skaluje się wraz z poziomem konta oraz jak obsługiwać 429 i 402 przy przesyłaniu filmów.
---

# Limity współbieżności {#concurrency-limits}

Limity współbieżności kontrolują, ile zadań Twoja organizacja może mieć jednocześnie w trakcie realizacji. Każda organizacja ma poziom konta, a ten poziom ustala jej limit współbieżności. Gdy osiągniesz limit, nowe zgłoszenia na sprawdzanych punktach końcowych poniżej są odrzucane z `429`, dopóki jedno z uruchomionych zadań nie zakończy się. Nie są one kolejkowane.

Limit dotyczy całej organizacji, we wszystkich kluczach API. To, które zgłoszenia są sprawdzane, zależy od punktu końcowego:

- `POST /v1/run` oraz wywołania Platform API przez `/v1/api/{vendor}/...` są sprawdzane dla każdego typu modelu, w tym operacji obrazu, audio, LLM i data API, na poziomach Bronze i Silver. Na poziomach Gold i Platinum liczone są tylko zadania wideo.
- Inne punkty końcowe, takie jak Chat Completions, Responses, Messages, OpenAI Images oraz zgodne z protokołem punkty końcowe Gemini i Volcengine, sprawdzają tylko zgłoszenia wideo.

## Jak to działa {#how-it-works}

Gdy wysyłasz sprawdzane zadanie, SandBase zlicza zadania, które Twoja organizacja ma obecnie w trakcie realizacji, czyli zadania w stanie `pending` lub `running`. Jeśli ta liczba jest już równa Twojemu limitowi, zgłoszenie jest natychmiast odrzucane z `429`. Nie jest tworzone żadne zadanie i nic nie jest naliczane.

Na poziomach Bronze i Silver liczba obejmuje każde żądanie w trakcie realizacji w Twojej organizacji, nie tylko wideo. Strumieniowe ukończenie czatu, które nadal jest otwarte, gdy wysyłasz sprawdzane zadanie, zajmuje jedno miejsce. Jeśli ta sama organizacja uruchamia długie strumieniowe czaty i zadania wideo, uwzględnij wszystkie przy planowaniu pojemności. Na poziomach Gold i Platinum liczone są tylko zadania wideo w trakcie realizacji.

Miejsce zwalnia się, gdy tylko zadanie osiągnie stan końcowy (`completed`, `failed` lub `timeout`). Po Twojej stronie nie ma nic do zwolnienia. Ponieważ miejsca zwalniają się, gdy zadania się kończą, a nie po upływie czasu, ten `429` różni się od limitu [rate limit](/guides/rate-limiting) na minutę. Czekanie stałego interwału nie gwarantuje zwolnienia miejsca. Zamiast tego poczekaj, aż jedno z Twoich zadań się zakończy.

## Domyślne limity {#default-limits}

Każda nowa organizacja zaczyna na poziomie **Bronze**, z limitem 2 jednoczesnych zadań. Twój poziom zwiększa się automatycznie na podstawie kwoty pojedynczego skutecznego doładowania.

| Poziom | Pojedyncze doładowanie | Współbieżność |
|-------|---------------|-------------|
| Bronze | Domyślnie | 2 zadania |
| Silver | $10 lub więcej | 10 zadań |
| Gold | $100 lub więcej | 20 wideo |
| Platinum | $500 lub więcej | 100 wideo |
| Diamond | Skontaktuj się z działem sprzedaży | Niestandardowy |

- **Pojedyncze doładowanie, a nie suma narastająca.** Dwa doładowania po $60 utrzymują Cię na poziomie Silver. Jedno doładowanie $100 przenosi Cię na Gold.
- **Tylko podwyższenia.** Późniejsze, mniejsze doładowanie nigdy nie obniża Twojego poziomu.
- **Tylko płatne doładowania.** Kredyty promocyjne, kredyty za rejestrację i kupony nie zmieniają Twojego poziomu.
- **Działa od razu.** Nowe limity obowiązują przy następnym żądaniu po pomyślnym zakończeniu płatności.
- **Gold i Platinum liczą tylko wideo.** Inne zadania w trakcie realizacji nie zużywają ich miejsc. Limity na minutę dla żądań LLM i obrazów są wymienione w [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

## Zwiększanie limitu {#increasing-your-limit}

Najbardziej bezpośrednim sposobem podniesienia limitu jest pojedyncze doładowanie, które osiąga kolejny próg w powyższej tabeli.

Aby uzyskać więcej niż 100 jednoczesnych wideo lub miesięczną linię kredytową, [skontaktuj się z działem sprzedaży](https://www.sandbase.ai/contact-sales) albo napisz na [contact@sandbase.ai](mailto:contact@sandbase.ai) w sprawie poziomu **Diamond**. Limity Diamond są uzgadniane z działem sprzedaży SandBase dla Twojego obciążenia. Poziom jest konfigurowany przez zespół SandBase i nigdy nie jest zmieniany przez doładowania.

## Sprawdzanie kredytu przy zgłoszeniach wideo {#credit-check-on-video-submissions}

Oprócz sprawdzenia współbieżności SandBase szacuje koszt każdego zadania wideo przed jego zaakceptowaniem. Jeśli szacunek jest większy niż dostępny kredyt (saldo plus ewentualna linia kredytowa), zgłoszenie jest odrzucane z `402`. Nie jest tworzone żadne zadanie i nic nie jest naliczane.

- Każde zgłoszenie jest sprawdzane względem bieżącego salda. Zadania nadal w trakcie realizacji nie zostały jeszcze obciążone, więc zostaw zapas, gdy wysyłasz kilka wideo naraz.
- Jeśli cena modelu zależy od wyniku, który istnieje dopiero po uruchomieniu, kosztu nie da się oszacować z góry. Zgłoszenie jest akceptowane i rozliczane normalnie po zakończeniu zadania.

## Obsługa błędów współbieżności {#handling-concurrency-errors}

### 429: osiągnięto limit współbieżności {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Nie jest wysyłany nagłówek `Retry-After`. Limit jest znany z góry, więc najbardziej niezawodnym podejściem jest nigdy go nie przekraczać. Ogranicz po stronie klienta liczbę zadań wideo, które masz jednocześnie w toku, i wysyłaj następne dopiero po zakończeniu poprzedniego:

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

Jeśli nadal otrzymujesz `429`, na przykład dlatego, że inna usługa w tej samej organizacji również wysyła zgłoszenia, wycofaj się i spróbuj ponownie. Użyj wykładniczego backoffu z jitterem i zrezygnuj po ograniczonej liczbie prób zamiast ponawiać w ciasnej pętli.

### 402: niewystarczający kredyt na to wideo {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Nie ponawiaj. Doładuj konto albo wybierz krótszy czas trwania lub niższą rozdzielczość, które kosztują mniej.

### Zgodne API {#compatible-apis}

Punkty końcowe zgodne z protokołem zwracają te błędy w swoim natywnym formacie. Na przykład zgodny z Volcengine punkt końcowy `/api/v3/contents/generations/tasks` zwraca `RateLimitExceeded` dla `429` oraz `AccountOverdueError` dla `402`.

## Powiązane {#related}

- [Rate limits](/guides/rate-limiting): limity żądań na minutę
- [Pricing](/guides/billing): kredyty i doładowania
- [Errors](/api-reference/errors): wszystkie kody błędów
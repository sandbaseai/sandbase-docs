---
i18nSource: db83eea22d1dbfa8
title: Limity szybkości
description: Obsługuj limity szybkości API SandBase bezpiecznie, stosując ograniczone ponowienia, jitter, kolejki i obsługę żądań z uwzględnieniem idempotencji.
---

# Limity szybkości {#rate-limits}

Twoja organizacja ma ustawione limity żądań na minutę zgodnie z jej [poziomem konta](/guides/concurrency-limits#default-limits).
Są one współdzielone przez każdy klucz API w organizacji i liczone w ruchomym oknie jednej minuty. Dostawcy modeli upstream mogą również zwracać własne odpowiedzi `429 Too Many Requests`.

## Domyślne limity według poziomu konta {#default-limits-by-account-level}

Twój poziom jest ustawiany przez największe pojedyncze płatne doładowanie, jak opisano w [Concurrency limits](/guides/concurrency-limits#default-limits).

| Poziom | Pojedyncze doładowanie | Żądania LLM / min | Żądania obrazów / min | Darmowe modele / min |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Domyślnie | 120 | 20 | 30 |
| Silver | $10 lub więcej | 600 | 60 | 60 |
| Gold | $100 lub więcej | 2,000 | 300 | 200 |
| Platinum | $500 lub więcej | 5,000 | 1,000 | 500 |
| Diamond | Skontaktuj się z działem sprzedaży | Niestandardowe | Niestandardowe | Niestandardowe |

- **Żądania LLM** obejmują `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages` oraz punkty końcowe Gemini `generateContent` i `streamGenerateContent`, w tym modele obrazów wywoływane przez Gemini `generateContent`.
- **Żądania obrazów** obejmują modele obrazów przesyłane przez `POST /v1/run`, `POST /v1/chat/completions` oraz punkty końcowe OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Model obrazu wywołany przez Chat Completions liczy się zarówno do limitu LLM, jak i limitu obrazów. Modele obrazów wywołane przez Gemini `generateContent` liczą się tylko do limitu LLM.
- **Darmowe modele** to modele, których ID kończy się na `:free`, na przykład `deepseek/deepseek-v4.1-flash:free`. Są liczone osobno od limitu LLM i oba limity mają zastosowanie. Płatny model z tym samym ID bez `:free` nie ma limitu darmowych modeli.
- Limity **Diamond** są ustawiane dla Twojego obciążenia we współpracy z działem sprzedaży SandBase. [Skontaktuj się z działem sprzedaży](https://www.sandbase.ai/contact-sales), aby uzyskać więcej niż limity Platinum.
- Limit ustawiony przez SandBase dla Twojej organizacji zastępuje domyślny limit LLM, niezależnie od tego, czy jest wyższy, czy niższy. Dotyczy on również `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions` oraz zgodnych z Volcengine i Tripo punktów końcowych zadań, które nie mają domyślnego limitu LLM. Każdy klucz API w organizacji jest liczony do tych samych limitów, więc tworzenie większej liczby kluczy ich nie zwiększa.
- Jeśli Twoje obciążenie wymaga wyższego limitu, skontaktuj się z pomocą techniczną SandBase, podając organizację, aplikację, oczekiwany stały poziom ruchu oraz oczekiwany poziom skokowy.
- Punkty końcowe odpytywane cyklicznie, takie jak `GET /v1/run/{id}`, nie są liczone.

## Obsługa odpowiedzi 429 {#handle-a-429-response}

Odpowiedzi limitu szybkości generowane przez platformę dla `/v1/*` używają prostego ciała błędu:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Limity obrazów i darmowych modeli zwracają komunikat zaczynający się od `Image rate limit reached` lub
`Free model rate limit reached` oraz podają nazwę limitu, doładowanie, które go zwiększa, i (dla darmowych modeli) płatny model,
na który należy przełączyć. Punkty końcowe zgodne z protokołem zwracają to samo `429` we własnej otoczce błędu,
takiej jak format błędu Anthropic lub Google. Odpowiedź pochodząca od dostawcy może używać zgodnego z punktem końcowym formatu błędu
i może zawierać nagłówki limitu szybkości dostawcy.

Nagłówki `Retry-After` i nagłówki pozostałego limitu nie są gwarantowane. Jeśli `Retry-After` jest obecny, należy go respektować. W przeciwnym razie użyj
wykładniczego backoffu z jitterem i maksymalną liczbą prób.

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

OpenAI SDK obsługuje też wbudowane ponawianie przez `max_retries`. Wybierz świadomie albo ponawianie SDK, albo pętlę ponawiania
w aplikacji, aby ponawiania nie mnożyły się między warstwami.

## Ponawiaj tylko bezpieczne operacje {#retry-only-safe-operations}

Powtórzone żądanie inferencji może utworzyć drugą generację i spowodować dodatkowy koszt. Ponawiaj je tylko wtedy, gdy
Twoja aplikacja akceptuje ponowne wygenerowanie. Nie ponawiaj automatycznie żądania zmieniającego stan, chyba że operacja dokumentuje
idempotencję albo Twoja aplikacja może udowodnić, że pierwsza próba się nie powiodła.

W przypadku żądań strumieniowych `429` zwykle pojawia się przed rozpoczęciem strumienia. Gdy tylko pojawią się bajty, traktuj rozłączenie
jako przerwaną generację, a nie zakładaj błędu limitu szybkości. Zachowaj lub odrzuć częściowy wynik zgodnie z wymaganiami
Twojego produktu; rozpoczęcie od nowa tworzy nową generację.

## Kontroluj przepustowość {#control-throughput}

- Ogranicz współbieżność zamiast wypuszczać nieograniczoną partię naraz.
- Kolejkuj zadania o gwałtownych skokach ruchu i wygładzaj tempo wysyłania.
- Unikaj duplikatów żądań i buforuj ponownie używalne wyniki, gdy pozwalają na to wymagania dotyczące prywatności i świeżości.
- Używaj oddzielnych kluczy do własności, kontroli wydatków i unieważniania — nie po to, by omijać limity platformy.
- Zapisuj punkt końcowy, model, status HTTP i zanonimizowane ciało błędu na potrzeby rozwiązywania problemów.
- Skontaktuj się z pomocą techniczną SandBase, gdy obciążenie wymaga wyższego limitu niż zapewnia poziom konta.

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

Współbieżność to nie to samo co liczba żądań na minutę. Dostosuj oba parametry do obserwowanej latencji i limitów
Twojego poziomu konta.

::: info Codzienne darmowe wywołania API danych
100 darmowych wywołań API danych organizacji na dzień UTC to przydział rozliczeniowy, a nie limit szybkości. Wywołania ponad ten limit są
rozliczane za każde wywołanie, a nie odrzucane. Zobacz [Daily free API calls](/guides/billing#daily-free-api-calls).
:::

::: tip Współbieżność
Przesyłanie zadań jest również ograniczone przez liczbę zadań, które Twoja organizacja może uruchomić jednocześnie, zależnie od poziomu konta:
każdy typ modelu na `POST /v1/run` i `/v1/api/*` w Bronze i Silver oraz zadania wideo na każdym punkcie końcowym.
To `429` oznacza `organization concurrency limit exceeded` i znika po zakończeniu działającego zadania, a nie po upływie czasu. Zobacz
[Concurrency limits](/guides/concurrency-limits).
:::

## Powiązane wskazówki {#related-guidance}

- [Obsługa błędów](/guides/error-handling)
- [Streaming](/guides/streaming)
- [API error reference](/api-reference/errors)
- [Klucze API](/getting-started/api-keys)
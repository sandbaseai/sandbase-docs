---
i18nSource: db83eea22d1dbfa8
title: Ratenlimits
description: SandBase-API-Ratenlimits sicher handhaben mit begrenzten Wiederholungen, Jitter, Warteschlangen und idempotenzbewusster Anforderungsverarbeitung.
---

# Ratenlimits {#rate-limits}

Ihre Organisation hat Anfragen-pro-Minute-Limits, die durch ihre [Kontostufe](/guides/concurrency-limits#default-limits) festgelegt sind.
Sie werden von jedem API-Schlüssel in der Organisation gemeinsam genutzt und über ein gleitendes Ein-Minuten-Fenster gezählt. Upstream-Modellanbieter können außerdem ihre eigenen `429 Too Many Requests`-Antworten zurückgeben.

## Standardlimits nach Kontostufe {#default-limits-by-account-level}

Ihre Stufe wird durch Ihre größte einzelne bezahlte Aufladung festgelegt, wie in [Concurrency limits](/guides/concurrency-limits#default-limits) beschrieben.

| Stufe | Einzelne Aufladung | LLM-Anfragen / min | Bildanfragen / min | Freie Modelle / min |
|-------|--------------------|--------------------|--------------------|---------------------|
| Bronze | Standard | 120 | 20 | 30 |
| Silber | $10 oder mehr | 600 | 60 | 60 |
| Gold | $100 oder mehr | 2,000 | 300 | 200 |
| Platin | $500 oder mehr | 5,000 | 1,000 | 500 |
| Diamant | Vertrieb kontaktieren | Benutzerdefiniert | Benutzerdefiniert | Benutzerdefiniert |

- **LLM-Anfragen** zählen `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages` sowie die Gemini-Endpunkte `generateContent` und `streamGenerateContent`, einschließlich Bildmodellen, die über Gemini `generateContent` aufgerufen werden.
- **Bildanfragen** zählen Bildmodelle, die über `POST /v1/run`, `POST /v1/chat/completions` und die OpenAI Images-Endpunkte (`/v1/images/generations`, `/v1/images/edits`) übermittelt werden. Ein Bildmodell, das über Chat Completions aufgerufen wird, zählt sowohl zum LLM- als auch zum Bildlimit. Bildmodelle, die über Gemini `generateContent` aufgerufen werden, zählen nur zum LLM-Limit.
- **Freie Modelle** sind Modelle, deren ID auf `:free` endet, z. B. `deepseek/deepseek-v4.1-flash:free`. Sie werden getrennt vom LLM-Limit gezählt, und beide gelten. Das kostenpflichtige Modell mit derselben ID ohne `:free` hat kein Limit für freie Modelle.
- **Diamant**-Limits werden für Ihre Workload mit dem SandBase-Vertrieb festgelegt. [Vertrieb kontaktieren](https://www.sandbase.ai/contact-sales) für mehr als die Platin-Limits.
- Ein von SandBase für Ihre Organisation festgelegtes Limit ersetzt das Standard-LLM-Limit, höher oder niedriger. Es gilt auch für `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions` sowie die kompatiblen Task-Endpunkte von Volcengine und Tripo, für die es kein Standard-LLM-Limit gibt. Jeder API-Schlüssel in der Organisation zählt zu denselben Limits, daher erhöht das Erstellen weiterer Schlüssel diese nicht.
- Wenn Ihre Workload ein höheres Limit benötigt, wenden Sie sich mit der Organisation, der Anwendung, der erwarteten Dauerlast und der erwarteten Spitzenlast an den SandBase-Support.
- Polling-Endpunkte wie `GET /v1/run/{id}` werden nicht gezählt.

## Eine 429-Antwort behandeln {#handle-a-429-response}

Von der Plattform generierte Rate-Limit-Antworten für `/v1/*` verwenden einen flachen Fehlerkörper:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Bild- und Free-Model-Limits geben eine Meldung zurück, die mit `Image rate limit reached` oder
`Free model rate limit reached` beginnt und das Limit, die Aufladung, die es erhöht, sowie (für freie Modelle) das
kostenpflichtige Modell nennt, zu dem gewechselt werden soll. Protokollkompatible Endpunkte geben dasselbe `429` in ihrem eigenen Fehler-Envelope zurück,
etwa im Anthropic- oder Google-Fehlerformat. Eine vom Anbieter stammende Antwort kann das Fehlerformat des kompatiblen Endpunkts verwenden
und Anbieter-Rate-Limit-Header enthalten.

`Retry-After`- und verbleibende Kontingent-Header sind nicht garantiert. Wenn `Retry-After` vorhanden ist, beachten Sie ihn. Andernfalls verwenden Sie
exponentielles Backoff mit Jitter und eine maximale Anzahl von Versuchen.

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

Das OpenAI SDK unterstützt außerdem integrierte Wiederholungen über `max_retries`. Wählen Sie entweder SDK-Wiederholungen oder eine Anwendungs-Wiederholungsschleife
bewusst aus, damit sich Wiederholungen nicht über mehrere Ebenen vervielfachen.

## Nur sichere Operationen erneut versuchen {#retry-only-safe-operations}

Eine wiederholte Inferenzanfrage kann eine zweite Generierung erzeugen und zusätzliche Kosten verursachen. Versuchen Sie sie nur erneut, wenn Ihre
Anwendung eine erneute Generierung akzeptiert. Versuchen Sie eine zustandsändernde Anfrage nicht automatisch erneut, es sei denn, die Operation dokumentiert
Idempotenz oder Ihre Anwendung kann nachweisen, dass der erste Versuch nicht erfolgreich war.

Bei Streaming-Anfragen trifft ein `429` normalerweise ein, bevor der Stream beginnt. Sobald Bytes angekommen sind, behandeln Sie eine Trennung
als unterbrochene Generierung und nicht als angenommenen Rate-Limit-Fehler. Behalten oder verwerfen Sie Teilausgaben gemäß
den Anforderungen Ihres Produkts; ein erneuter Start erzeugt eine neue Generierung.

## Durchsatz steuern {#control-throughput}

- Begrenzen Sie die Parallelität, statt einen unbegrenzten Batch auf einmal freizugeben.
- Stellen Sie sprunghafte Arbeit in eine Warteschlange und glätten Sie die Sende-Rate.
- Vermeiden Sie doppelte Anfragen und cachen Sie wiederverwendbare Ergebnisse, wenn Datenschutz- und Aktualitätsanforderungen es zulassen.
- Verwenden Sie separate Schlüssel für Zuständigkeit, Ausgabenkontrollen und Widerruf — nicht, um Plattformlimits zu umgehen.
- Erfassen Sie den Endpunkt, das Modell, den HTTP-Status und den bereinigten Fehlerkörper zur Fehlerbehebung.
- Wenden Sie sich an den SandBase-Support, wenn eine Workload ein höheres Limit benötigt, als ihre Kontostufe bietet.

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

Parallelität ist nicht dasselbe wie Anfragen pro Minute. Stimmen Sie beides auf die beobachtete Latenz und die Limits
Ihrer Kontostufe ab.

::: info Tägliche kostenlose API-Aufrufe
Die 100 kostenlosen Data-API-Aufrufe der Organisation pro UTC-Tag sind eine Abrechnungszulage, kein Rate-Limit. Aufrufe darüber hinaus werden
pro Aufruf berechnet statt abgelehnt. Siehe [Tägliche kostenlose API-Aufrufe](/guides/billing#daily-free-api-calls).
:::

::: tip Parallelität
Auch Task-Einreichungen sind durch die Anzahl der Tasks begrenzt, die Ihre Organisation gleichzeitig ausführen kann, basierend auf ihrer Kontostufe:
jeder Modelltyp auf `POST /v1/run` und `POST /v1/api/*` bei Bronze und Silber sowie Video-Tasks auf jedem Endpunkt.
Dieses `429` meldet `organization concurrency limit exceeded` und wird zurückgesetzt, wenn ein laufender Task endet, nicht nach einem Timer. Siehe
[Concurrency limits](/guides/concurrency-limits).
:::

## Verwandte Hinweise {#related-guidance}

- [Fehlerbehandlung](/guides/error-handling)
- [Streaming](/guides/streaming)
- [API-Fehlerreferenz](/api-reference/errors)
- [API-Schlüssel](/getting-started/api-keys)
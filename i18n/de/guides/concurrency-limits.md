---
i18nSource: 7ac5e20719822439
title: Parallelitätsgrenzen
description: Wie viele Aufgaben Ihre Organisation gleichzeitig ausführen kann, wie sich das Limit mit Ihrem Kontostand erhöht und wie 429 und 402 bei Videoeinreichungen zu behandeln sind.
---

# Parallelitätsgrenzen {#concurrency-limits}

Parallelitätsgrenzen steuern, wie viele Aufgaben Ihre Organisation gleichzeitig in Bearbeitung haben kann. Jede Organisation hat eine Kontostufe, und die Stufe legt ihre Parallelitätsgrenze fest. Wenn Sie die Grenze erreichen, werden neue Übermittlungen an den unten aufgeführten geprüften Endpunkten mit `429` abgelehnt, bis eine Ihrer laufenden Aufgaben abgeschlossen ist. Sie werden nicht in eine Warteschlange gestellt.

Die Grenze gilt für die gesamte Organisation über alle API-Schlüssel hinweg. Welche Übermittlungen geprüft werden, hängt vom Endpunkt ab:

- `POST /v1/run` und Platform API-Aufrufe über `/v1/api/{vendor}/...` werden für jeden Modelltyp geprüft, einschließlich Bild-, Audio-, LLM- und Data-API-Operationen, auf Bronze und Silver. Auf Gold und Platinum werden nur Videoaufgaben gezählt.
- Andere Endpunkte, wie Chat Completions, Responses, Messages, OpenAI Images sowie die protokollkompatiblen Gemini- und Volcengine-Endpunkte, prüfen nur Videoübermittlungen.

## So funktioniert es {#how-it-works}

Wenn Sie eine geprüfte Aufgabe übermitteln, zählt SandBase die Aufgaben, die Ihre Organisation derzeit in Bearbeitung hat, also Aufgaben im Status `pending` oder `running`. Wenn diese Anzahl bereits Ihr Limit erreicht hat, wird die Übermittlung sofort mit `429` abgelehnt. Es wird keine Aufgabe erstellt und nichts berechnet.

Auf Bronze und Silver umfasst die Zählung jede laufende Anfrage in Ihrer Organisation, nicht nur Video. Eine Streaming-Chat-Completions-Anfrage, die noch offen ist, wenn Sie eine geprüfte Aufgabe übermitteln, belegt einen Slot. Wenn dieselbe Organisation lange Streaming-Chats und Video-Jobs ausführt, berücksichtigen Sie bei der Kapazitätsplanung alle davon. Auf Gold und Platinum werden nur laufende Videoaufgaben gezählt.

Ein Slot wird frei, sobald eine Aufgabe einen Endzustand erreicht (`completed`, `failed` oder `timeout`). Auf Ihrer Seite muss nichts freigegeben werden. Da Slots frei werden, wenn Aufgaben abgeschlossen sind, und nicht nach einem Timer, unterscheidet sich dieses `429` von einem minutenbasierten [Rate Limit](/guides/rate-limiting). Das Warten auf ein festes Intervall garantiert keinen freien Slot. Warten Sie stattdessen, bis eine Ihrer eigenen Aufgaben abgeschlossen ist.

## Standardgrenzen {#default-limits}

Jede neue Organisation startet auf **Bronze** mit einem Limit von 2 gleichzeitigen Aufgaben. Ihre Stufe erhöht sich automatisch basierend auf der Höhe einer einzelnen erfolgreichen Aufladung.

| Stufe | Einzelne Aufladung | Parallelität |
|-------|--------------------|--------------|
| Bronze | Standard | 2 Aufgaben |
| Silver | $10 oder mehr | 10 Aufgaben |
| Gold | $100 oder mehr | 20 Videos |
| Platinum | $500 oder mehr | 100 Videos |
| Diamond | Vertrieb kontaktieren | Benutzerdefiniert |

- **Einzelne Aufladung, kein kumulierter Gesamtbetrag.** Zwei Aufladungen à $60 lassen Sie auf Silver. Eine Aufladung von $100 bringt Sie auf Gold.
- **Nur Upgrades.** Eine spätere, kleinere Aufladung senkt Ihre Stufe nie.
- **Nur bezahlte Aufladungen.** Werbeguthaben, Anmeldeguthaben und Gutscheine ändern Ihre Stufe nicht.
- **Wirkt sofort.** Die neuen Grenzen gelten für Ihre nächste Anfrage, sobald die Zahlung erfolgreich war.
- **Gold und Platinum zählen nur Videos.** Andere laufende Aufgaben belegen ihre Slots nicht. Minutenbasierte Limits für LLM- und Bildanfragen sind unter [Rate limits](/guides/rate-limiting#default-limits-by-account-level) aufgeführt.

## Erhöhung Ihres Limits {#increasing-your-limit}

Der direkteste Weg, Ihr Limit zu erhöhen, ist eine einzelne Aufladung, die die nächste Schwelle in der obigen Tabelle erreicht.

Für mehr als 100 gleichzeitige Videos oder für eine monatliche Kreditlinie [kontaktieren Sie den Vertrieb](https://www.sandbase.ai/contact-sales) oder schreiben Sie an [contact@sandbase.ai](mailto:contact@sandbase.ai) bezüglich der **Diamond**-Stufe. Diamond-Limits werden mit dem SandBase-Vertrieb für Ihre Arbeitslast vereinbart. Die Stufe wird vom SandBase-Team eingerichtet und niemals durch Aufladungen geändert.

## Kreditprüfung bei Videoübermittlungen {#credit-check-on-video-submissions}

Zusätzlich zur Parallelitätsprüfung schätzt SandBase vor der Annahme die Kosten jeder Videoaufgabe. Wenn die Schätzung höher ist als Ihr verfügbares Guthaben (Kontostand plus etwaige Kreditlinie), wird die Übermittlung mit `402` abgelehnt. Es wird keine Aufgabe erstellt und nichts berechnet.

- Jede Übermittlung wird mit Ihrem aktuellen Guthaben abgeglichen. Laufende Aufgaben wurden noch nicht berechnet, also lassen Sie bei mehreren gleichzeitig übermittelten Videos genügend Puffer.
- Wenn der Preis eines Modells von einer Ausgabe abhängt, die erst nach der Ausführung existiert, können die Kosten nicht im Voraus geschätzt werden. Die Übermittlung wird akzeptiert und bei Abschluss der Aufgabe normal abgerechnet.

## Umgang mit Parallelitätsfehlern {#handling-concurrency-errors}

### 429: Parallelitätsgrenze erreicht {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Es wird kein `Retry-After`-Header gesendet. Die Grenze ist im Voraus bekannt, daher ist der zuverlässigste Ansatz, sie niemals zu überschreiten. Begrenzen Sie clientseitig die Anzahl der Videoaufgaben, die Sie gleichzeitig in Bearbeitung haben, und senden Sie die nächste erst, nachdem eine vorherige abgeschlossen ist:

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

Wenn Sie dennoch ein `429` erhalten, zum Beispiel weil ein anderer Dienst in derselben Organisation ebenfalls übermittelt, warten Sie und versuchen Sie es erneut. Verwenden Sie exponentielles Backoff mit Jitter und geben Sie nach einer begrenzten Anzahl von Versuchen auf, statt in einer engen Schleife erneut zu versuchen.

### 402: nicht genügend Guthaben für dieses Video {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Nicht erneut versuchen. Laden Sie Guthaben auf oder wählen Sie eine kürzere Dauer oder niedrigere Auflösung, die weniger kostet.

### Kompatible APIs {#compatible-apis}

Protokollkompatible Endpunkte geben diese Fehler in ihrem eigenen nativen Format zurück. Zum Beispiel gibt der Volcengine-kompatible Endpunkt `/api/v3/contents/generations/tasks` `RateLimitExceeded` für `429` und `AccountOverdueError` für `402` zurück.

## Verwandt {#related}

- [Rate limits](/guides/rate-limiting): Anfragelimits pro Minute
- [Pricing](/guides/billing): Guthaben und Aufladungen
- [Errors](/api-reference/errors): alle Fehlercodes
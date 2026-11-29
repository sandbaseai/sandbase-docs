---
i18nSource: 9b70935eb68b9dc1
title: Preise und Nutzung
description: Aktuelle Modellpreise finden, Aufgabenkosten prüfen und die SandBase-Abrechnung sicher verwalten.
---

# Preisgestaltung und Nutzung {#pricing-and-usage}

SandBase verwendet Pay-as-you-go-Abrechnung. Modellverfügbarkeit, Preisformeln, Cache-Multiplikatoren und kapazitätsspezifische
Gebühren können sich unabhängig voneinander ändern, daher sollten Integrationen Live-Metadaten lesen, statt sich auf kopierte Preis-
tabellen zu verlassen.

## Tägliche kostenlose API-Aufrufe {#daily-free-api-calls}

Jede Organisation erhält 100 kostenlose Daten-API-Aufrufe (Suche, Social, Scraping, E-Commerce, Finanzen) pro UTC-Tag. Das
Kontingent wird von allen berechtigten Daten-APIs und allen Schlüsseln der Organisation gemeinsam genutzt und wird um 00:00 UTC
zurückgesetzt. LLMs und Medienmodelle sind nicht berechtigt. Einige Daten-APIs sind ebenfalls nicht berechtigt: teurere oder
formelbepreiste, wie einige Batch-Endpunkte, Crawl-Endpunkte, Xiaohongshu PGY und die Douyin Xingtu `kol-*`-Routen, werden ab dem
ersten Aufruf berechnet. Um ein Tool zu prüfen, führen Sie `sandbase_inspect` aus: Berechtigte Tools tragen `pricing.free_quota`,
und Tools ohne dieses Feld werden immer berechnet.

- Aufrufe innerhalb des Kontingents werden nicht berechnet, und eine Organisation mit einem Kontostand von null kann sie dennoch nutzen.
- Nach dem 100. Aufruf funktionieren berechtigte Aufrufe weiterhin und werden pro Aufruf zum vom Tool angezeigten Preis berechnet. Sie
  werden nicht abgelehnt oder rate-limitiert, weil das Kontingent aufgebraucht ist.
- Nicht genutzte Aufrufe werden nicht auf den nächsten Tag übertragen.

In den [SandBase MCP-Tools](/setup/) markiert `sandbase_inspect` berechtigte Tools mit `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` gibt das heutige Kontingent als `free_api_quota` mit
`daily_limit`, `used_today`, `remaining` und `resets_at` zurück; `used_today` und `remaining` werden weggelassen, wenn die Anzahl
vorübergehend nicht verfügbar ist. Nachdem ein Lauf abgeschlossen ist, melden `sandbase_run` und `sandbase_run_get`
`free_quota_status`: `free` (durch das Kontingent abgedeckt), `overage` (nachdem das Kontingent aufgebraucht war berechnet) oder
`degraded` (nicht berechnet, weil die Kontingentanzahl nicht verfügbar war).

## Abrechnung in der Console verwalten {#manage-billing-in-the-console}

Verwenden Sie **Developer → Billing**, um Ihr Guthaben anzuzeigen, Credits zu kaufen, Auto-Top-up einzurichten, Coupons einzulösen und die für Ihre
Organisation verfügbaren Abrechnungseinstellungen zu verwalten. Öffnen Sie **Developer → Activities → Usage** für Zusammenfassungen von Anfragen,
Tokens und Kosten auf Organisationsebene.

::: info Öffentliche API-Grenze
Endpunkte für Guthaben, Aufladung, Abrechnungs-Export und organisationsweite Nutzung sind derzeit nicht Teil der unterstützten
öffentlichen API. Automatisieren Sie keine Console-Netzwerkanfragen und verlassen Sie sich nicht auf interne Console-Routen.
:::

## Aktuelle Modellpreise lesen {#read-current-model-pricing}

Ermitteln Sie zuerst ein aktiviertes Modell:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Fordern Sie dann die vollständige Model Card an:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Der Listen-Endpunkt ist für die Ermittlung optimiert und lässt absichtlich detaillierte Token-, Cache- und Reasoning-Preise weg.
Lesen Sie die detaillierte Preisgestaltung des ausgewählten Modells aus `model_card` in der Detailantwort. Es gibt keine universelle Formel,
die für jedes LLM, Medienmodell, Embedding-Modell oder jede API-Fähigkeit gilt.

## Die erfassten Kosten einer Aufgabe prüfen {#check-one-task-s-recorded-cost}

Wenn ein Vorgang eine Task-ID zurückgibt, fragen Sie den Abrechnungsdatensatz ab:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Die Antwort unterscheidet zwischen den aktuellen `cost` und `estimated_cost` und meldet, ob die Abrechnung endgültig ist. Verwenden Sie `cost`
nicht für den Abgleich der Abrechnung, bis `settled` `true` ist. Task-Datensätze sind operative Nachschlagedaten und kein Buchungsjournal.
Verwenden Sie die Abrechnungsdatensätze und CSV-Exporte unter **Developer → Activities → Usage** für den Abgleich und langfristige Aufzeichnungen.

## Praktiken zur Kostenkontrolle {#cost-control-practices}

- Ermitteln Sie die aktuelle Model Card, bevor Sie eine neue Arbeitslast starten.
- Prüfen Sie `capability_tags`, `supported_modes` und `unified_schema`; günstigere Alternativen sind nur dann nützlich, wenn sie das erforderliche
  Eingabe- und Ausgabeverhalten unterstützen.
- Begrenzen Sie unnötigen Prompt-Kontext und setzen Sie ein angemessenes Limit für Ausgabe-Tokens, wenn das ausgewählte Modell dies unterstützt.
- Behandeln Sie Caching als modellspezifisch. Prüfen Sie die Model Card und die zurückgegebenen Nutzungsfelder, statt einen providerweiten
  Rabatt anzunehmen.
- Zeichnen Sie Task-IDs nur für die Task-Kostenabfrage auf; für asynchrone `/v1/run`-Arbeiten zeichnen Sie die zurückgegebene undurchsichtige Run-ID auf
  und pollen Sie `GET /v1/run/{id}` nur, solange der Status `pending` oder `running` ist.
- Verwenden Sie die in der Console bereitgestellten Ausgabekontrollen für Ihre Organisation.

## Zahlungsfehler {#payment-errors}

Ein API-Vorgang kann HTTP `402` zurückgeben, wenn die Organisation die Anfrage nicht finanzieren kann. Fehlerhüllen variieren je nach
API-Kompatibilitätsoberfläche, daher sollten Sie den HTTP-Status und das dokumentierte Fehlerobjekt behandeln, statt auf einen einzelnen
Meldungsstring zu prüfen. Nachdem Sie die Abrechnung in der Console behoben haben, wiederholen Sie den Vorgang gemäß den Idempotenz- und
Wiederherstellungsregeln des Vorgangs.

Videoeinreichungen werden ebenfalls vor dem Start gegen ihre geschätzten Kosten geprüft. Eine einzelne Aufladung von 10 $ oder mehr
erhöht Ihr Kontostufenlevel, wodurch mehr Aufgaben gleichzeitig und mehr Anfragen pro Minute ausgeführt werden können. Siehe
[Concurrency limits](/guides/concurrency-limits) und [Rate limits](/guides/rate-limiting).

Siehe [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost) und
[Errors](/api-reference/errors) für die aktuellen öffentlichen Verträge.
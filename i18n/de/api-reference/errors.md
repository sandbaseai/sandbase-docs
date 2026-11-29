---
i18nSource: 71b2b38016497f33
title: API-Fehler
description: SandBase-API-Fehler nach HTTP-Status, Endpunktfamilie, dokumentierter Antwortstruktur und Wiederholsicherheit behandeln.
---

# API-Fehler {#api-errors}

SandBase verwendet standardmäßige HTTP-Statuscodes, stellt jedoch keinen einheitlichen Fehlerkörper bereit. Verzweigen Sie zuerst nach dem HTTP-Status und parsen Sie dann das für den aufgerufenen Endpunkt dokumentierte Antwortschema. Verlangen Sie nicht, dass jeder Fehler `code`, `param`, `message` oder `request_id` enthält.

## Antwortformen {#response-shapes}

Die Core-Middleware und mehrere `/v1/*`-Endpunkte geben einen flachen Fehler zurück:

```json
{"error":"organization rate limit exceeded"}
```

Ressourcen der Agents-Plattform (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) geben ein OpenAI-ähnliches Objekt mit einem stabilen `code` zurück. Siehe [Fehler der Agents-Plattform](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Die Events-API für Webhooks (`/events/webhooks*`) gibt `{"code":<http status>,"message":"..."}` zurück. Siehe [Webhooks](/api-reference/webhooks#authentication-and-errors).

OpenAI-kompatible Endpunkte behalten einen OpenAI-kompatiblen Envelope bei. `POST /v1/messages` behält einen Anthropic-kompatiblen Envelope bei:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Verwenden Sie die [OpenAPI-Spezifikation](/openapi.yaml) für die genauen Statuscodes und Schemas einer öffentlichen Operation.

## HTTP-Statusbehandlung {#http-status-handling}

| Status | Typische Bedeutung | Client-Aktion |
|---|---|---|
| `400` | Ungültige Eingabe oder nicht unterstützter Parameter | Korrigieren Sie die Anfrage anhand des Endpunkts und des ausgewählten Modellschemas. |
| `401` | Fehlende, ungültige, widerrufene oder abgelaufene Anmeldedaten | Ersetzen oder rotieren Sie die Anmeldedaten; nicht unverändert erneut versuchen. |
| `402` | Die Anfrage kann nicht finanziert werden oder ein Ausgabenlimit wurde erreicht | Beheben Sie das Guthaben oder das Schlüssellimit vor einem erneuten Versuch. |
| `403` | Die Anmeldedaten haben keine Berechtigung, oder ein Kompatibilitätsendpunkt bildet einen Ausgabenfehler auf 403 ab | Prüfen Sie den endpunktspezifischen Envelope und verwenden Sie einen autorisierten Schlüssel. |
| `404` | Modell oder Ressource ist für den Aufrufer nicht verfügbar | Überprüfen Sie die aktuelle Modell-ID oder Ressourcen-ID. |
| `409` | Konflikt im Ressourcenstatus | Lesen Sie den aktuellen Status, bevor Sie entscheiden, ob ein erneuter Versuch sicher ist. |
| `422` | Semantisch ungültige Ressourceneingabe | Korrigieren Sie die dokumentierten Feldwerte. |
| `429` | Organisationsweite Anfragen-pro-Minute-Grenze oder Parallelitätsgrenze | Wiederholen Sie den Versuch mit begrenztem Backoff und Jitter, wenn die Operation gefahrlos wiederholt werden kann. |
| `500`, `502`, `503`, `504` | SandBase- oder Upstream-Fehler | Wiederholen Sie den Versuch nur, wenn die Operation gefahrlos wiederholt werden kann. |

Nicht jeder Endpunkt dokumentiert jeden Status in dieser Tabelle. Die OpenAPI-Antwortzuordnung der Operation ist maßgeblich.

## Authentifizierungsfehler {#authentication-errors}

Dokumentierte Authentifizierungsnachrichten umfassen:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Ein Scoped Key, der außerhalb seines Scopes verwendet wird, gibt stattdessen `403` mit einem verschachtelten Body zurück: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Ressourcen der Agents-Plattform geben denselben `code` in ihrem eigenen Envelope zurück.

Verwenden Sie `Authorization: Bearer $SANDBASE_API_KEY` für Standardendpunkte. `POST /v1/messages` akzeptiert auch `x-api-key`; protokollkompatible Google-Endpunkte dokumentieren ihre eigenen unterstützten Schlüssel-Header.

Ein widerrufener Schlüssel kann nicht erneut aktiviert werden. Erstellen Sie einen Ersatz, aktualisieren Sie die konsumierende Anwendung, verifizieren Sie sie und entfernen Sie dann alle verbleibenden Verweise auf den alten Schlüssel.

## Ratenlimits {#rate-limits}

`organization rate limit exceeded` (`429`) bedeutet, dass Ihre Organisation ihr LLM-Anfragen-pro-Minute-Limit erreicht hat, das alle ihre API-Schlüssel gemeinsam nutzen. Der Standard hängt von Ihrer Kontostufe ab; ein von SandBase für Ihre Organisation festgelegtes Limit ersetzt ihn. Bild- und Free-Model-(`:free`)-Anfragen haben eigene Limits pro Minute; ihre `429`-Meldung beginnt mit `Image rate limit reached` oder `Free model rate limit reached` und nennt das Limit sowie die Aufladung, die es erhöht. Protokollkompatible Endpunkte geben diese Fehler in ihrem eigenen Envelope zurück. Siehe [Ratenlimits](/guides/rate-limiting#default-limits-by-account-level) für die Zahlen.

Wenn eine Antwort `Retry-After` enthält, beachten Sie es. Andernfalls verwenden Sie begrenztes exponentielles Backoff mit Jitter. Siehe [Ratenlimits](/guides/rate-limiting) für Muster zur Anfragedämpfung.

Task-Einreichungen haben zwei zusätzliche Prüfungen. `organization concurrency limit exceeded` (`429`) bedeutet, dass Ihre Organisation bereits so viele Tasks in Bearbeitung hat, wie ihre Kontostufe erlaubt; die Sperre wird aufgehoben, wenn ein laufender Task abgeschlossen ist. Auf Bronze und Silver gilt dies für jeden Modelltyp bei `POST /v1/run` und `/v1/api/*` sowie für Video-Einreichungen auf anderen Endpunkten. Auf Gold und Platinum werden nur Video-Tasks gezählt. `insufficient credit for estimated video cost` (`402`) bedeutet, dass die geschätzten Kosten höher sind als Ihr Guthaben plus Kreditlinie; laden Sie vor einem erneuten Versuch Guthaben auf. Siehe [Parallelitätsgrenzen](/guides/concurrency-limits).

## Sicherheit bei Wiederholungen {#retry-safety}

Verwenden Sie diese Entscheidungsreihenfolge:

1. Bestimmen Sie, ob die Operation bereits eine nach außen sichtbare Wirkung erzeugt hat.
2. Wiederholen Sie eine unveränderte `400`, `401`, `402`, `403`, `404` oder `422`-Anfrage nicht.
3. Lesen Sie bei `409` den aktuellen Ressourcenstatus, bevor Sie es erneut versuchen.
4. Wiederholen Sie `429`- und vorübergehende `5xx`-Antworten nur eine kleine, begrenzte Anzahl von Malen.
5. Bevor Sie eine Create-, Trigger-, Upload- oder External-Action-Anfrage erneut senden, stellen Sie sicher, dass die Operation idempotent ist oder dass Ihre Anwendung Duplikate abgleichen kann.

Eine geeignete Verzögerung ist:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Fehler der Agents-Plattform {#agents-platform-errors}

Agents, Sessions, Skills, MCP-Verbindungen und Secrets geben einen gemeinsamen Envelope zurück. Für die meisten Codes ist `message` ein fester, sicherer Satz; `invalid_request` kann eine kurze Erklärung enthalten, etwa welche Eingabeform oder Option nicht unterstützt wird. Verzweige anhand von `code`, nicht anhand von `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` ist `authentication_error` für 401, `server_error` für 5xx und sonst `invalid_request_error`.

| HTTP | `code` | Bedeutung | Was zu tun ist |
|---|---|---|---|
| 400 | `invalid_request` | Fehlerhaft formatierte oder unbekannte Felder, fehlgeschlagene Validierung oder eine nicht unterstützte Option | Korrigiere die Anfrage; nicht unverändert erneut versuchen |
| 400 | `skill_not_found` | Ein referenziertes Skill oder eine Version ist nicht verfügbar | Korrigiere die `skills` des Agent |
| 401 | `unauthorized` | Fehlende, ungültige oder widersprüchliche API-Key-Header | Prüfe `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Das Ausgabenlimit des Schlüssels oder das Organisationsguthaben ist aufgebraucht | Guthaben hinzufügen oder das Limit erhöhen |
| 403 | `insufficient_scope` | Der Schlüssel ist eingeschränkt und kann keine Agents-Ressourcen verwenden | Verwende einen standardmäßigen, in der Console erstellten Schlüssel |
| 403 | `org_disabled` | Der Organisation ist es nicht gestattet, Agents auszuführen | Support kontaktieren |
| 404 | `not_found` | Die Ressource existiert in deiner Organisation nicht | Prüfe die ID |
| 409 | `conflict` | Veraltete `row_version`, ein Zustand, der die Änderung nicht zulässt, oder ein mit einem anderen Body wiederverwendeter `Idempotency-Key` | Lies die Ressource erneut und entscheide dann |
| 409 | `session_input_pending` | Früherer Input wird noch übertragen | Warten; nicht mit einem neuen Key erneut senden |
| 409 | `session_input_expired` | Die Eingabeannahme ist abgelaufen | Vor dem erneuten Senden den Verlauf prüfen |
| 409 | `session_environment_unavailable` | Die Ausführungsumgebung ist nicht verfügbar | Warten oder eine neue Session erstellen |
| 413 | `request_too_large` | Der Request-Body oder die daraus eingefrorene Session-Konfiguration überschreitet das Größenlimit | Einen kleineren Body senden; nicht unverändert erneut versuchen |
| 429 | `quota_exceeded` | Agents-Quota überschritten | Später erneut versuchen |
| 502 | `executor_rejected`, `executor_contract_error` | Die Ausführungsschicht hat die Anfrage abgelehnt oder unerwartet geantwortet | Die Agent-Konfiguration prüfen und dann erneut versuchen |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Eine Abhängigkeit ist vorübergehend nicht verfügbar | Mit Backoff und demselben `Idempotency-Key` erneut versuchen |

`skill_runtime_incompatible` kann ebenfalls auftreten; es wird als 503 mit der Meldung `internal error` zurückgegeben.

## Streaming-Fehler {#streaming-failures}

Nachdem ein Stream gestartet wurde, kann ein Fehler im Stream-Format dieses Protokolls eintreffen, statt als neue HTTP-Antwort. Behandle den Stream als unvollständig, behalte alle Teil-Ausgaben, die deine Anwendung benötigt, und versuche es nur erneut, wenn das erneute Erzeugen der Anfrage sicher ist. Gehe nicht davon aus, dass jeder Provider dasselbe terminale Ereignis oder denselben Abschlussgrund ausgibt.

## Operatives Debugging {#operational-debugging}

Protokolliere den Endpoint, den HTTP-Status, das ausgewählte Modell oder die Ressourcen-ID, den Zeitstempel und jede sichere Request-ID, die vom Server zurückgegeben wird. Protokolliere niemals Authorization-Header, API-Keys, Credential-Werte oder sensible Prompt-Inhalte.

Verwende [Developer → Activities](https://www.sandbase.ai/console/activities), um den Request-Verlauf der Organisation zu prüfen. Wenn du einen anhaltenden Fehler meldest, füge bereinigte Request-Metadaten und die kleinste reproduzierbare Anfrage bei.

## Siehe auch {#see-also}

- [Authentifizierung](/api-reference/authentication)
- [Fehler und Wiederholungen](/guides/error-handling)
- [Ratenlimits](/guides/rate-limiting)
- [KI-lesbarer Fehlerleitfaden](/for-agents/errors)
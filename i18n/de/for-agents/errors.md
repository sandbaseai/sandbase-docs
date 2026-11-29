---
i18nSource: 5a1c3cd4c6fe37bc
title: KI-lesbarer Fehlerleitfaden
description: SandBase-API-Fehler nach Endpunktfamilie, HTTP-Status, Wiederholsicherheit und dokumentierter Antwortstruktur behandeln.
---

# Fehlerbehandlung für AI clients {#error-handling-for-ai-clients}

SandBase stellt kein einheitliches Fehlerschema bereit. Verzweigen Sie zuerst nach HTTP-Status und parsen Sie dann die für die Endpunktfamilie dokumentierte Antwortstruktur. Gehen Sie nicht davon aus, dass jede Antwort `code`, `param`, `request_id` oder eine bestimmte Meldungszeichenfolge enthält.

## Öffentliche Antwortstrukturen {#public-response-shapes}

Die Core-`/v1/*`-Middleware und mehrere Model- oder Resource-Endpunkte geben einen flachen Fehler zurück:

```json
{"error":"organization rate limit exceeded"}
```

Ressourcen der Agents-Plattform (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) geben ein OpenAI-artiges Objekt mit einem stabilen `code` zurück. Siehe [Fehler der Agents-Plattform](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI-kompatible Gateways behalten einen OpenAI-kompatiblen Envelope bei. `POST /v1/messages` behält den
Anthropic-kompatiblen Envelope bei:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP-Statusbehandlung {#http-status-handling}

| Status | Bedeutung | Client-Aktion |
|---|---|---|
| `400` | Ungültige Eingabe oder nicht unterstützter Parameter | Korrigieren Sie die Anfrage anhand des ausgewählten Endpunkts und des Model-Schemas. |
| `401` | Fehlende, ungültige, widerrufene oder abgelaufene Anmeldedaten | Ersetzen oder rotieren Sie die Anmeldedaten; nicht unverändert erneut versuchen. |
| `402` | Die Anfrage kann nicht finanziert werden oder ein Ausgabenlimit wurde erreicht | Beheben Sie Abrechnungs- oder Key-Limits vor einem erneuten Versuch. |
| `403` | Die Anmeldedaten haben keine Berechtigung, oder eine Kompatibilitätsschnittstelle bildet einen Ausgabefehler auf 403 ab | Prüfen Sie den dokumentierten Envelope und verwenden Sie einen autorisierten Key. |
| `404` | Model oder Resource nicht gefunden | Überprüfen Sie den aktuellen Modelnamen oder die Resource-ID. |
| `409` | Konflikt im Resource-Zustand | Lesen Sie den aktuellen Resource-Zustand, bevor Sie entscheiden, ob ein erneuter Versuch sicher ist. |
| `429` | Organisationsweite Anfragelimit-pro-Minute oder Parallelitätslimit | Wiederholen Sie den Versuch mit begrenztem exponentiellem Backoff und Jitter. |
| `500`, `502`, `503`, `504` | Vorübergehender Fehler von SandBase oder Upstream | Wiederholen Sie nur, wenn die Operation gefahrlos erneut ausgeführt werden kann. |

## Meldungen zu Authentifizierung und Rate-Limits {#authentication-and-rate-limit-messages}

Dokumentierte Authentifizierungsnachrichten umfassen:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Ein Scoped Key, der außerhalb seines Scopes verwendet wird, gibt stattdessen `403` mit einem verschachtelten Body zurück: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Ressourcen der Agents-Plattform geben denselben `code` in ihrem eigenen Envelope zurück.

Die LLM-Rate-Limit-Meldung lautet `organization rate limit exceeded` (das Anfragelimit pro Minute der Organisation,
das von allen ihren API keys gemeinsam genutzt wird). Limits für Bilder und Free-Modelle (`:free`) geben eine Meldung zurück, die das Limit und
das Top-up nennt, das es erhöht. Eine `429`-Antwort enthält derzeit keine `Retry-After`- oder `X-RateLimit-*`-Header. Die Standardwerte
hängen von der Kontoebene ab; siehe [Rate limits](/guides/rate-limiting#default-limits-by-account-level) und
[Concurrency limits](/guides/concurrency-limits#default-limits).

## Model- und Resource-Lookup {#model-and-resource-lookup}

Verwenden Sie `GET /v1/models`, um aktivierte Model-IDs zu ermitteln, und `GET /v1/models/{id_or_name}`, um ein Model vor
der Ausführung zu prüfen. Behandeln Sie eine Resource-ID als undurchsichtig und verifizieren Sie sie mit der passenden List- oder Get-Operation. Konstruieren Sie aus einem ID-Präfix keine andere Polling-URL.

## Retry-Algorithmus {#retry-algorithm}

Verwenden Sie begrenztes exponentielles Backoff mit Jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Wenden Sie diese Regeln an:

- wiederholen Sie `429` nach einer vom Client berechneten Verzögerung;
- wiederholen Sie vorübergehende `5xx`-Antworten nur eine kleine, begrenzte Anzahl von Malen;
- wiederholen Sie keine unveränderte `400`-, `401`-, `402`-, `403`- oder `404`-Anfrage;
- prüfen Sie die Idempotenz, bevor Sie eine Create-, Trigger- oder External-Action-Anfrage erneut ausführen;
- behalten Sie partielle Ausgaben bei, wenn ein Stream fehlschlägt, und entscheiden Sie, ob Fortsetzen oder Neustarten sicher ist;
- geben Sie den endgültigen HTTP-Status und den bereinigten, endpunktspezifischen Fehler an den Aufrufer zurück.

## Fehler der Agents-Plattform {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections und Secrets geben einen gemeinsamen Envelope zurück. Für die meisten Codes ist `message` ein fester, sicherer Satz; `invalid_request` kann eine kurze Erklärung enthalten, etwa welche Eingabeform oder Option nicht unterstützt wird. Verzweigen Sie nach `code`, nicht nach `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` ist `authentication_error` für 401, `server_error` für 5xx und andernfalls `invalid_request_error`.

| HTTP | `code` | Bedeutung | Was zu tun ist |
|---|---|---|---|
| 400 | `invalid_request` | Fehlerhafte oder unbekannte Felder, fehlgeschlagene Validierung oder eine nicht unterstützte Option | Korrigieren Sie die Anfrage; nicht unverändert erneut versuchen |
| 400 | `skill_not_found` | Ein referenzierter Skill oder eine Version ist nicht verfügbar | Korrigieren Sie die `skills` des Agents |
| 401 | `unauthorized` | Fehlende, ungültige oder widersprüchliche API-Key-Header | Prüfen Sie `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Key-Ausgabenlimit oder Organisationsguthaben erschöpft | Fügen Sie Guthaben hinzu oder erhöhen Sie das Limit |
| 403 | `insufficient_scope` | Der Key ist scoped und kann Agents-Ressourcen nicht verwenden | Verwenden Sie einen standardmäßigen, in Console erstellten Key |
| 403 | `org_disabled` | Die Organisation ist nicht berechtigt, Agents auszuführen | Kontaktieren Sie den Support |
| 404 | `not_found` | Die Resource existiert in Ihrer Organisation nicht | Prüfen Sie die ID |
| 409 | `conflict` | Veraltete `row_version`, ein Zustand, der die Änderung nicht zulässt, oder ein mit anderem Body wiederverwendeter `Idempotency-Key` | Lesen Sie die Resource erneut und entscheiden Sie dann |
| 409 | `session_input_pending` | Früherer Input wird noch übertragen | Warten Sie; nicht mit einem neuen Key erneut senden |
| 409 | `session_input_expired` | Die Input-Zulassung ist abgelaufen | Prüfen Sie den Verlauf, bevor Sie erneut senden |
| 409 | `session_environment_unavailable` | Die Ausführungsumgebung ist nicht verfügbar | Warten Sie oder erstellen Sie eine neue Session |
| 413 | `request_too_large` | Der Request-Body oder die daraus eingefrorene Session-Konfiguration überschreitet das Größenlimit | Senden Sie einen kleineren Body; nicht unverändert erneut versuchen |
| 429 | `quota_exceeded` | Agents-Quota überschritten | Später erneut versuchen |
| 502 | `executor_rejected`, `executor_contract_error` | Die Ausführungsschicht hat die Anfrage abgelehnt oder unerwartet geantwortet | Prüfen Sie die Agent-Konfiguration und versuchen Sie es dann erneut |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Eine Abhängigkeit ist vorübergehend nicht verfügbar | Mit Backoff und demselben `Idempotency-Key` erneut versuchen |

`skill_runtime_incompatible` kann ebenfalls auftreten; es wird als 503 mit der Meldung `internal error` zurückgegeben.

## Streaming-Fehler {#streaming-failures}

Nachdem eine Streaming-Antwort begonnen hat, kann ein Fehler im Stream-Format des Protokolls statt als neuer
HTTP-Status eintreffen. Behandeln Sie den Stream als unvollständig, schließen Sie ihn, behalten Sie alle partiellen Inhalte bei, die die Anwendung benötigt, und
wiederholen Sie den Versuch nur, wenn die Anfrage gefahrlos erneut ausgeführt werden kann.

## Siehe auch {#see-also}

- [Fehlercodes](/api-reference/errors) — öffentliche Antwortformate und gängige HTTP-Status
- [Rate limits](/guides/rate-limiting) — Behandlung von 429 und Glättung von Anfragen
- [Fehler und Retries](/guides/error-handling) — Implementierungsmuster
- [Authentifizierung](/api-reference/authentication) — unterstützte Anmeldedaten und Key-Lebenszyklus
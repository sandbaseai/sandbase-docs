---
i18nSource: 1ca587f67952664e
title: API-Authentifizierung
description: Authentifiziere SandBase-APIs mit Bearer-Tokens und unterstützten protokollkompatiblen API-Key-Headern.
---

# Authentifizierung {#authentication}

SandBase verwendet API-Schlüssel zur Authentifizierung öffentlicher API-Anfragen. Diese Seite behandelt die unterstützten Integrationsmethoden und
Praktiken zur Schlüsselverwaltung. Die Console-Authentifizierung und ihre internen APIs sind nicht Teil des öffentlichen API-Vertrags.

## Authentifizierungsmethoden {#authentication-methods}

Standardmäßige SandBase `/v1/*`-Endpunkte erfordern ein Bearer-Token. Anthropic Messages und Google Gemini-kompatible Operationen akzeptieren außerdem ihre nativen, SDK-kompatiblen API-Schlüsselpositionen.

### Bearer-Token {#bearer-token}

Fügen Sie den Schlüssel im `Authorization`-Header ein:

```http
Authorization: Bearer sk-your-api-key
```

Dies ist die Standardmethode, die von OpenAI-kompatiblen SDKs verwendet wird.

### Anthropic Messages: x-api-key-Header {#anthropic-messages-x-api-key-header}

Fügen Sie den Schlüssel im `x-api-key`-Header ein:

```http
x-api-key: sk-your-api-key
```

Dieser Header wird nur von `POST /v1/messages` unterstützt. Andere öffentliche Endpunkte lesen ihn nicht aus; verwenden Sie Bearer-Authentifizierung für Chat Completions, `/v1/run` und Ressourcen-APIs.

### Priorität {#priority}

Nur für `POST /v1/messages` hat `x-api-key` Vorrang, wenn beide Header vorhanden sind.

### Google Gemini-kompatible API-Schlüssel {#google-gemini-compatible-api-keys}

Gemini GenerateContent- und Interactions-Operationen akzeptieren `x-goog-api-key`, `Authorization: Bearer …` oder den `key`-Query-Parameter, in dieser Prioritätsreihenfolge. Bevorzugen Sie einen Header, da Anmeldedaten in der Query-String in Protokollen und im Browserverlauf erscheinen können. Siehe [Google Gemini](/api-reference/gemini-generate-content) und [Gemini Interactions](/api-reference/gemini-interactions) für die unterstützten Pfade.

### Extraktionslogik {#extraction-logic}

Standardendpunkte lesen nur `Authorization: Bearer <key>`. Die Anthropic Messages-Middleware liest zuerst `x-api-key`
und fällt dann auf den Bearer-Header zurück. Ressourcen der Agents-Plattform akzeptieren `Authorization: Bearer` oder
`X-API-Key` (siehe unten). Die [Webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) akzeptiert ebenfalls beide
Header und verwendet den Bearer-Header, wenn beide vorhanden sind. Eine fehlende unterstützte Anmeldedaten führt zu `401 Unauthorized`.

### Ressourcen der Agents-Plattform {#agents-platform-resources}

`/v1/agents*` (einschließlich `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
und `/v1/skills*` akzeptieren den Schlüssel in beiden Headern:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Wenn sowohl `Authorization: Bearer` als auch `X-API-Key` gesendet werden, müssen sie denselben Schlüssel enthalten; unterschiedliche Werte führen zu `401 unauthorized`. Das wiederholte Senden eines der beiden Header führt ebenfalls zu 401.
- `OpenAI-Beta` ist optional. Falls vorhanden, muss es `agents=v1` sein.
- Leseanfragen benötigen die Berechtigung `agents.read`, Schreibanfragen `agents.write`. Standardmäßige, in der Console erstellte Schlüssel haben beide. Eingeschränkte, von SandBase ausgestellte Schlüssel, wie CLI Login-Schlüssel, geben `403 insufficient_scope` zurück.
- `402 spending_limit_exceeded` bedeutet, dass das Ausgabenlimit des Schlüssels oder das Organisationsguthaben erschöpft ist.
- Fehler verwenden den [Agents-Fehler-Envelope](/api-reference/errors#agents-platform-errors), nicht das unten gezeigte flache `{"error": "…"}`-Format.

## API-Schlüssel-Format {#api-key-format}

Neu in der Console erstellte API-Schlüssel haben dieses Format:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Komponente | Beschreibung |
|-----------|-------------|
| `sk-` | Standardpräfix für „secret key“ |
| `xxxx...` | 64 hexadezimale Zeichen, generiert aus 32 zufälligen Bytes |

Legacy-`sk-sb-...`-Schlüssel bleiben bis zu ihrem Ablauf oder ihrer Widerrufung nutzbar. Clients sollten Schlüssel als undurchsichtige Zeichenfolgen behandeln
anstatt eine Anmeldedaten aufgrund ihres Präfixes oder ihrer Länge abzulehnen.

::: warning
Geben Sie Ihren API-Schlüssel niemals in clientseitigem Code, öffentlichen Repositories oder Protokollen preis. Behandeln Sie ihn wie ein Passwort.
:::

## API-Schlüssel erstellen {#create-api-keys}

### Über die Console {#via-console}

1. Melden Sie sich in der [SandBase Console](https://www.sandbase.ai/console) an
2. Öffnen Sie **Developer → API Keys**
3. Klicken Sie auf **New key**
4. Geben Sie dem Schlüssel einen beschreibenden Namen (z. B. „Production Backend“, „Development“)
5. Kopieren Sie den Schlüssel sofort — er wird nicht erneut angezeigt

### Schlüsseleigenschaften {#key-properties}

| Eigenschaft | Beschreibung |
|----------|-------------|
| Name | Menschenlesbares Label zur Identifikation |
| Organization | Die Organisation, zu der dieser Schlüssel gehört |
| Enabled | Ob der Schlüssel aktiv ist |
| Spending Limit | Optionales Ausgabenlimit pro Schlüssel |
| Expires At | Optionales Ablaufdatum |
| Created At | Wann der Schlüssel erstellt wurde |

Standardmäßige, in der Console erstellte Schlüssel verwenden Zugriff auf Organisationsebene für die dokumentierte öffentliche API. Von SandBase ausgestellte Anmeldedaten, wie CLI Login-Schlüssel, können einen eingeschränkten Scope haben. Die Console zeigt für Standard-Schlüssel keine vom Benutzer ausgewählten Scopes an.

## Schlüssel-Lebenszyklus {#key-lifecycle}

### Rotation {#rotation}

So rotieren Sie einen Schlüssel:

1. Erstellen Sie einen neuen Schlüssel in der Console
2. Aktualisieren Sie Ihre Anwendung, damit sie den neuen Schlüssel verwendet
3. Verifizieren Sie, dass der neue Schlüssel in der Produktion funktioniert
4. Widerrufen Sie den alten Schlüssel

::: tip
Erstellen Sie immer den neuen Schlüssel, bevor Sie den alten widerrufen, um Ausfallzeiten zu vermeiden.
:::

### Widerruf {#revocation}

Widerrufene Schlüssel können keine neuen Anfragen authentifizieren. Die API gibt `401 Unauthorized` mit der Nachricht zurück:

```json
{"error":"API key has been revoked"}
```

### Ablauf {#expiration}

Schlüssel können optional ein Ablaufdatum haben. Abgelaufene Schlüssel geben `401 Unauthorized` mit der Nachricht zurück:

```json
{"error":"API key has expired"}
```

## Anforderungen an die Endpunkt-Authentifizierung {#endpoint-authentication-requirements}

| Endpunkt | Auth-Methode | Beschreibung |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API-Schlüssel (Bearer) | Chat Completions |
| `POST /v1/responses` | API-Schlüssel (Bearer) | OpenAI-kompatible Responses API |
| `POST /v1/messages` | API-Schlüssel (Bearer oder x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API-Schlüssel (x-goog-api-key, Bearer oder Query-Key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API-Schlüssel (x-goog-api-key, Bearer oder Query-Key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API-Schlüssel (Bearer oder X-API-Key) | Ressourcen der Agents-Plattform |

Die SandBase Console verwendet einen separaten Browser-Authentifizierungsfluss. Ihre internen Anfragen sind keine unterstützten öffentlichen
Endpunkte und dürfen nicht von Integrationen verwendet werden.

## Organisationsisolierung {#organization-isolation}

API-Schlüssel sind auf eine Organisation beschränkt. Wenn Sie sich mit einem Schlüssel authentifizieren:

- Sie können nur auf Ressourcen zugreifen, die zu Ihrer Organisation gehören
- Nutzung und Abrechnung werden pro Organisation nachverfolgt

## Fehlerantworten {#error-responses}

| HTTP-Status | Nachricht | Ursache |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Kein Schlüssel angegeben |
| 401 | `invalid API key` | Schlüssel nicht in der Datenbank gefunden |
| 401 | `API key has been revoked` | Schlüssel wurde deaktiviert |
| 401 | `API key has expired` | Schlüssel liegt nach dem Ablaufdatum |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Ausgabenlimit auf Schlüssel-Ebene erreicht; prüfen Sie den dokumentierten Fehlervertrag des Endpunkts |
| 403 | `API key is not authorized for this endpoint` | Eingeschränkter Schlüssel wurde an einem Endpunkt außerhalb seines Scopes verwendet |

Diese Nachrichten werden im flachen Body `{"error":"<message>"}` zurückgegeben, außer bei `403`-Scope-Fehlern. Bei Modell- und Konto
-Endpunkten verwenden diese `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
bei Ressourcen der Agents-Plattform verwenden sie den [Agents-Fehler-Envelope](/api-reference/errors#agents-platform-errors) mit
`code` `insufficient_scope`.
## Sicherheits-Best Practices {#security-best-practices}

### Do {#do}

- **Schlüssel in Umgebungsvariablen speichern** — Keys niemals im Quellcode hart codieren
- **Separate Keys pro Umgebung verwenden** — Unterschiedliche Keys für Entwicklung, Staging, Produktion
- **Ablaufdaten festlegen** — Wählen Sie ein Rotationsintervall, das zu Ihrer Sicherheitsrichtlinie passt
- **Nutzung überwachen** — Prüfen Sie die Console auf unerwartete Aktivitäten
- **Standard-Keys nur für Workloads verwenden, die öffentlichen API-Zugriff benötigen** — Bewahren Sie eingeschränkte CLI Login-Anmeldedaten in ihrem verwalteten Ablauf auf

### Don't {#don-t}

- **Keys nicht in die Versionsverwaltung einchecken** — Fügen Sie `.env` zu `.gitignore` hinzu
- **Nicht einen Key über mehrere nicht zusammenhängende Anwendungen hinweg teilen** — Separate Keys machen Rotation und Incident Response sicherer
- **Keys nicht im clientseitigen Code offenlegen** — Immer über Ihr Backend weiterleiten
- **API-Keys nicht protokollieren** — Schwärzen Sie Keys in Anwendungsprotokollen

### Beispiel für Umgebungsvariablen {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## Ratenbegrenzung nach Key {#rate-limiting-by-key}

Anforderungsgrenzen werden pro Organisation durch deren Kontostufe festgelegt und von allen ihren API-Keys gemeinsam genutzt, sodass das Erstellen weiterer
Keys diese nicht erhöht. Die API sendet keine Header für das verbleibende Kontingent.

Siehe [Ratenbegrenzung](/guides/rate-limiting) für Details zu Limits und zum Umgang mit 429-Antworten.
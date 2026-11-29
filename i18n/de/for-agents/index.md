---
i18nSource: eadadb3edba4094d
title: KI-lesbare Dokumentation
description: Alles, was ein AI-Agent braucht, um die SandBase API zu entdecken und zu nutzen — einseitige Zusammenfassung.
---

# KI-freundliche API-Übersicht {#ai-friendly-api-overview}

::: info Sitzungsvertrag
Eine Session (`ses_*`) führt genau eine gespeicherte Agent-Version aus; erstellen Sie sie direkt mit `POST /v1/agents/sessions`. Laufzeitinstanzen bleiben intern und werden niemals zurückgegeben.
:::

> Eine knappe Referenz für Menschen und KI-Agents. Für Nur-Text-Versionen, die für die LLM-Aufnahme optimiert sind, siehe [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Was ist SandBase? {#what-is-sandbase}

SandBase ist eine Infrastrukturplattform für KI-Agents. Ein API-Schlüssel kann auf aktivierte Models und APIs über Sprache, Bild, Video, Audio, Suche und Daten sowie Agent-Workflows zugreifen. Entdecken Sie den aktuellen Katalog, statt sich auf eine feste Anzahl zu verlassen.

## API-Basis-URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Authentifizierung {#authentication}

Alle Anfragen erfordern ein Bearer-Token:

```
Authorization: Bearer sk-YOUR_KEY
```

Holen Sie sich Ihren Schlüssel unter [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Schnellbeispiel {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Kern-APIs {#core-apis}

| Methode | Route | Beschreibung |
|--------|----------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI-kompatibler Chat; optionale Fähigkeiten hängen vom ausgewählten Modell ab |
| `POST` | `/v1/messages` | Anthropic-kompatible Messages-API |
| `POST` | `/v1/run` | Senden Sie eine Modellgenerierung unter Verwendung des modellspezifischen Schemas |
| `GET` | `/v1/run/{id}` | Fragen Sie den Status der asynchronen Generierung ab und rufen Sie Ergebnisse ab |
| `GET` | `/v1/models` | Listen Sie aktivierte logische Modelle auf; standardmäßig der LLM-Typ |
| `GET` | `/v1/models/{id_or_name}` | Modell-Details, Schema, Fähigkeiten und Preise abrufen |
| `GET` | `/v1/tasks/{task_id}/cost` | Aufgabenkosten und Nutzung abrufen |

## Zusätzliche API-Gruppen {#additional-api-groups}

Über die Kern-Generierungs-APIs hinaus stellt SandBase APIs für das Lebenszyklusmanagement von Agents bereit. Siehe den [AI API Guide](./full) für gängige Workflows und die [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) für den vollständigen Vertrag.

| Gruppe | Wichtige Routen | Zweck |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Gespeicherte Agent-Definitionen erstellen und versionieren |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Einen Agent ausführen, Eingaben senden und Live-Ereignisse streamen |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Versionierte Instruktionspakete, die Agents einbinden |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Remote-HTTPS-MCP-Tools und ihre nur schreibbaren Bearer-Tokens |

Ressourcen der Agents-Plattform akzeptieren `Authorization: Bearer` oder `X-API-Key` und geben bei Fehlern `{"error":{"type","code","param","message"}}` zurück.

## Preismodell {#pricing-model}

Bezahlung nach Nutzung. Die Preisgestaltung ist modellspezifisch und kann sich unabhängig von dieser Seite ändern:

- **Modellpreise**: Lesen Sie die aktuelle Formel und die Einheiten des ausgewählten Modells aus `model_card`
- **Tokenpreise**: können Input-, Output-, Cache- oder Reasoning-Komponenten enthalten, wenn sie von diesem Modell angegeben werden
- **Medien und andere Operationen**: können pro Anfrage, Dauer, Auflösung oder andere modellspezifische Einheiten verwenden
- **Data APIs** (Suche, Social, Scraping, E-Commerce, Finance): Jede Organisation erhält 100 kostenlose Aufrufe pro UTC-Tag, gemeinsam über alle berechtigten Data APIs hinweg; danach werden Aufrufe pro Call abgerechnet, nicht blockiert. In MCP zeigen berechtigte Tools `pricing.free_quota` in `sandbase_inspect`, und `sandbase_account` gibt `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`) zurück. Siehe [Tägliche kostenlose API-Aufrufe](/guides/billing#daily-free-api-calls).

Ermitteln Sie die aktuelle Modell-ID mit `GET /v1/models` und prüfen Sie dann `GET /v1/models/{id_or_name}`, bevor Sie eine Anfrage senden. Gehen Sie nicht davon aus, dass Preis- oder Cache-Rabatte zwischen Anbietern geteilt werden.

Wenn eine Operation eine Task-ID zurückgibt, prüfen Sie die erfassten Kosten:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Rate Limits {#rate-limits}

Minutenlimits für LLM-, Bild- und Free-Model-Anfragen sowie das Parallelitätslimit hängen vom Kontostand der Organisation ab
und werden von allen ihren API-Schlüsseln gemeinsam genutzt. Siehe [Rate limits](/guides/rate-limiting#default-limits-by-account-level). Eine `429`-Antwort enthält keine Quota- oder `Retry-After`-Header; verwenden Sie begrenztes
exponentielles Backoff mit Jitter. Siehe den [Error Guide](./errors).

---

## Weiterführende Lektüre {#further-reading}

- [AI API Guide](./full) — Kern-Workflows, Request-/Response-Strukturen und curl-Beispiele
- [Models & Pricing](./models) — Live-Modellerkennung, Preise und Fähigkeitsleitfaden
- [Error Guide](./errors) — dokumentierte Antwortstrukturen, HTTP-Behandlung und sichere Wiederholungen
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — maschinenlesbare OpenAPI 3.1

## Nur-Text-Versionen (für KI-Agents) {#plain-text-versions-for-ai-agents}

| Datei | URL | Inhalt |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Kompakte Zusammenfassung (~60 Zeilen) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Erweiterter, auf KI ausgerichteter API-Leitfaden |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Maschinenlesbare OpenAPI-3.1-Spezifikation |
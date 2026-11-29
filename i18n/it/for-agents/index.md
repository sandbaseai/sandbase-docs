---
i18nSource: eadadb3edba4094d
title: Documentazione leggibile dall'IA
description: Tutto ciò che un agente IA deve scoprire e usare l'API SandBase — riepilogo in una sola pagina.
---

# Panoramica dell'API AI-Friendly {#ai-friendly-api-overview}

::: info Contratto di Sessione
Una Session (`ses_*`) esegue una sola versione salvata di Agent; creala direttamente con `POST /v1/agents/sessions`. Le istanze di runtime rimangono interne e non vengono mai restituite.
:::

> Un riferimento conciso sia per gli esseri umani sia per gli agenti AI. Per le versioni in testo semplice ottimizzate per l'ingestione da parte di LLM, vedi [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Che cos'è SandBase? {#what-is-sandbase}

SandBase è una piattaforma di infrastruttura per agenti AI. Una sola chiave API può accedere ai Model e alle API abilitati in ambito linguistico, immagini, video, audio, ricerca e dati, oltre ai workflow di Agent. Scopri il catalogo corrente invece di affidarti a un conteggio fisso.

## URL base dell'API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Autenticazione {#authentication}

Tutte le richieste richiedono un token Bearer:

```
Authorization: Bearer sk-YOUR_KEY
```

Ottieni la tua chiave in [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Esempio rapido {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## API principali {#core-apis}

| Metodo | Route | Descrizione |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | Chat compatibile con OpenAI; le capacità opzionali dipendono dal model selezionato |
| `POST` | `/v1/messages` | API messages compatibile con Anthropic |
| `POST` | `/v1/run` | Invia una generazione del model usando il suo schema specifico |
| `GET` | `/v1/run/{id}` | Interroga lo stato della generazione asincrona e recupera i risultati |
| `GET` | `/v1/models` | Elenca i model logici abilitati; per impostazione predefinita usa il tipo LLM |
| `GET` | `/v1/models/{id_or_name}` | Ottieni dettagli del model, schema, capacità e prezzi |
| `GET` | `/v1/tasks/{task_id}/cost` | Ottieni il costo e l'utilizzo del task |

## Gruppi API aggiuntivi {#additional-api-groups}

Oltre alle API principali di generazione, SandBase fornisce API per la gestione del ciclo di vita di Agent. Vedi la [Guida API AI](./full) per i workflow comuni e la [specifica OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) per il contratto completo.

| Gruppo | Route chiave | Scopo |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Crea e versiona le definizioni salvate di Agent |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Esegui un Agent, invia input e trasmetti eventi live |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Bundle di istruzioni versionati che gli Agent montano |
| **Connessioni MCP e Secret** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Strumenti MCP HTTPS remoti e i loro token Bearer in sola scrittura |

Le risorse della piattaforma Agents accettano `Authorization: Bearer` o `X-API-Key` e restituiscono `{"error":{"type","code","param","message"}}` in caso di errore.

## Modello di prezzo {#pricing-model}

Paga per utilizzo. Il prezzo dipende dal model e può cambiare indipendentemente da questa pagina:

- **Prezzi del model**: leggi la formula corrente e le unità del model selezionato da `model_card`
- **Prezzi dei token**: possono includere componenti di input, output, cache o reasoning quando dichiarate da quel model
- **Media e altre operazioni**: possono usare unità per richiesta, durata, risoluzione o altre unità specifiche del model
- **API dati** (search, social, scraping, e-commerce, finance): ogni organizzazione riceve 100 chiamate gratuite al giorno UTC, condivise tra le API dati idonee; dopo di ciò, le chiamate vengono fatturate per chiamata, non bloccate. In MCP, gli strumenti idonei mostrano `pricing.free_quota` in `sandbase_inspect`, e `sandbase_account` restituisce `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Vedi [Chiamate API gratuite giornaliere](/guides/billing#daily-free-api-calls).

Scopri l'ID del model corrente con `GET /v1/models`, poi ispeziona `GET /v1/models/{id_or_name}` prima di inviare una richiesta. Non presumere che i prezzi o gli sconti sulla cache siano condivisi tra provider.

Quando un'operazione restituisce un task ID, ispeziona il costo registrato:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Limiti di frequenza {#rate-limits}

I limiti al minuto per le richieste LLM, image e free-model, e il limite di concorrenza, dipendono dal livello dell'account dell'organizzazione e sono condivisi da tutte le sue chiavi API. Vedi [Limiti di frequenza](/guides/rate-limiting#default-limits-by-account-level). Una risposta `429` non include quota né header `Retry-After`; usa un backoff esponenziale limitato con jitter. Vedi la [Guida agli errori](./errors).

---

## Ulteriori letture {#further-reading}

- [Guida API AI](./full) — workflow principali, forme di request/response ed esempi curl
- [Model e prezzi](./models) — scoperta live dei model, prezzi e indicazioni sulle capacità
- [Guida agli errori](./errors) — forme di risposta documentate, gestione HTTP e sicurezza dei retry
- [Spec OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 leggibile dalla macchina

## Versioni in testo semplice (per agenti AI) {#plain-text-versions-for-ai-agents}

| File | URL | Contenuto |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Riepilogo compatto (~60 righe) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Guida API estesa orientata all'AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Specifica OpenAPI 3.1 leggibile dalla macchina |
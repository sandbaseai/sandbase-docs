---
i18nSource: 5a1c3cd4c6fe37bc
title: Guida agli errori leggibile dall'IA
description: Gestisci gli errori dell'API SandBase in base alla famiglia di endpoint, allo stato HTTP, alla sicurezza del retry e alla struttura di risposta documentata.
---

# Gestione degli errori per i client AI {#error-handling-for-ai-clients}

SandBase non espone uno schema di errore universale. Fai branching prima sullo stato HTTP, poi analizza la forma della risposta
documentata per la famiglia di endpoint. Non assumere che ogni risposta contenga `code`, `param`, `request_id` o un
messaggio specifico.

## Forme di risposta pubbliche {#public-response-shapes}

Il middleware core `/v1/*` e diversi endpoint di modello o risorsa restituiscono un errore piatto:

```json
{"error":"organization rate limit exceeded"}
```

Le risorse della piattaforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) restituiscono un oggetto in stile OpenAI con un `code` stabile. Vedi [Errori della piattaforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

I gateway compatibili con OpenAI mantengono un envelope compatibile con OpenAI. `POST /v1/messages` mantiene l'envelope
compatibile con Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Gestione degli stati HTTP {#http-status-handling}

| Status | Significato | Azione del client |
|---|---|---|
| `400` | Input non valido o parametro non supportato | Correggi la richiesta usando l'endpoint e lo schema del modello selezionati. |
| `401` | Credenziale mancante, non valida, revocata o scaduta | Sostituisci o ruota la credenziale; non riprovare senza modifiche. |
| `402` | La richiesta non può essere finanziata o è stato raggiunto un limite di spesa | Risolvi la fatturazione o i limiti della chiave prima di riprovare. |
| `403` | La credenziale non ha i permessi, oppure una superficie di compatibilità mappa un errore di spesa a 403 | Esamina l'envelope documentato e usa una chiave autorizzata. |
| `404` | Modello o risorsa non trovati | Verifica il nome del modello corrente o l'ID della risorsa. |
| `409` | Conflitto nello stato della risorsa | Leggi lo stato più recente della risorsa prima di decidere se un retry è sicuro. |
| `429` | Limite di richieste al minuto dell'organizzazione o limite di concorrenza | Riprova con backoff esponenziale limitato e jitter. |
| `500`, `502`, `503`, `504` | Errore transitorio di SandBase o dell'upstream | Riprova solo quando l'operazione è sicura da ripetere. |

## Messaggi di autenticazione e di limite di frequenza {#authentication-and-rate-limit-messages}

I messaggi di autenticazione documentati includono:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Una chiave con scope usata fuori dal proprio ambito restituisce invece `403` con un body annidato: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Le risorse della piattaforma Agents restituiscono lo stesso `code` nel proprio envelope.

Il messaggio di limite di frequenza LLM è `organization rate limit exceeded` (il limite di richieste al minuto dell'organizzazione,
condiviso da tutte le sue API key). I limiti per immagini e per i modelli gratuiti (`:free`) restituiscono un messaggio che indica il limite e il
top-up che lo aumenta. Una risposta `429` al momento non include gli header `Retry-After` o `X-RateLimit-*`. I valori predefiniti
dipendono dal livello dell'account; vedi [Limiti di frequenza](/guides/rate-limiting#default-limits-by-account-level) e
[Limiti di concorrenza](/guides/concurrency-limits#default-limits).

## Ricerca di modelli e risorse {#model-and-resource-lookup}

Usa `GET /v1/models` per scoprire gli ID dei modelli abilitati e `GET /v1/models/{id_or_name}` per ispezionare un modello prima
dell'esecuzione. Tratta un ID di risorsa come opaco e verificalo con la relativa operazione di list o get. Non costruire un
URL di polling diverso a partire da un prefisso dell'ID.

## Algoritmo di retry {#retry-algorithm}

Usa backoff esponenziale limitato con jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Applica queste regole:

- riprova `429` dopo un delay calcolato dal client;
- riprova le risposte transitorie `5xx` solo un numero piccolo e limitato di volte;
- non riprovare una richiesta `400`, `401`, `402`, `403` o `404` invariata;
- verifica l'idempotenza prima di ripetere qualsiasi richiesta di create, trigger o azione esterna;
- conserva l'output parziale quando uno stream fallisce e decidi se continuare o riavviare sia sicuro;
- esponi al chiamante lo stato HTTP finale e l'errore sanificato specifico dell'endpoint.

## Errori della piattaforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, connessioni MCP e Secrets restituiscono un solo envelope. Per la maggior parte dei codici, `message` è una frase fissa e sicura; `invalid_request` può contenere una breve spiegazione, ad esempio quale forma di input o opzione non è supportata. Fai branching su `code`, non su `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` è `authentication_error` per 401, `server_error` per i 5xx, e `invalid_request_error` altrimenti.

| HTTP | `code` | Significato | Cosa fare |
|---|---|---|---|
| 400 | `invalid_request` | Campi malformati o sconosciuti, validazione fallita o opzione non supportata | Correggi la richiesta; non riprovare senza modifiche |
| 400 | `skill_not_found` | Uno Skill o una versione referenziata non è disponibile | Correggi gli `skills` dell'Agent |
| 401 | `unauthorized` | Header API key mancanti, non validi o in conflitto | Controlla `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Limite di spesa della chiave o saldo dell'organizzazione esaurito | Aggiungi crediti o aumenta il limite |
| 403 | `insufficient_scope` | La chiave ha uno scope e non può usare le risorse Agents | Usa una chiave standard creata da Console |
| 403 | `org_disabled` | L'organizzazione non è autorizzata a eseguire Agents | Contatta il supporto |
| 404 | `not_found` | La risorsa non esiste nella tua organizzazione | Controlla l'ID |
| 409 | `conflict` | `row_version` obsoleta, uno stato che non consente la modifica, o un `Idempotency-Key` riutilizzato con un body diverso | Leggi di nuovo la risorsa, poi decidi |
| 409 | `session_input_pending` | Un input precedente è ancora in fase di consegna | Attendi; non reinviare con una nuova chiave |
| 409 | `session_input_expired` | L'ammissione dell'input è scaduta | Ispeziona la cronologia prima di inviare di nuovo |
| 409 | `session_environment_unavailable` | L'ambiente di esecuzione non è disponibile | Attendi o crea una nuova Session |
| 413 | `request_too_large` | Il body della richiesta, o la configurazione della Session congelata da esso, supera il limite di dimensione | Invia un body più piccolo; non riprovare senza modifiche |
| 429 | `quota_exceeded` | Quota Agents superata | Riprova più tardi |
| 502 | `executor_rejected`, `executor_contract_error` | Il livello di esecuzione ha rifiutato la richiesta o ha risposto in modo inatteso | Controlla la configurazione dell'Agent, poi riprova |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Una dipendenza non è temporaneamente disponibile | Riprova con backoff e lo stesso `Idempotency-Key` |

`skill_runtime_incompatible` può comparire anche; viene restituito come 503 con il messaggio `internal error`.

## Errori durante lo streaming {#streaming-failures}

Dopo che una risposta in streaming è iniziata, un errore può arrivare nel formato stream del protocollo invece che come un nuovo
stato HTTP. Tratta lo stream come incompleto, chiudilo, conserva qualsiasi contenuto parziale necessario all'applicazione e
riprova solo quando la richiesta è sicura da ripetere.

## Vedi anche {#see-also}

- [Codici di errore](/api-reference/errors) — formati di risposta pubblici e stati HTTP comuni
- [Limiti di frequenza](/guides/rate-limiting) — gestione di 429 e smoothing delle richieste
- [Errori e retry](/guides/error-handling) — pattern di implementazione
- [Autenticazione](/api-reference/authentication) — credenziali supportate e ciclo di vita delle chiavi
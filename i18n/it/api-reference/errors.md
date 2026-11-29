---
i18nSource: 71b2b38016497f33
title: Errori API
description: Gestisci gli errori dell'API SandBase in base allo stato HTTP, alla famiglia di endpoint, alla struttura di risposta documentata e alla sicurezza del retry.
---

# Errori API {#api-errors}

SandBase usa codici di stato HTTP standard, ma non espone un unico corpo di errore universale. Fai branching prima sul codice di stato HTTP, poi analizza lo schema di risposta documentato per l'endpoint chiamato. Non richiedere che ogni errore contenga `code`, `param`, `message` o `request_id`.

## Forme della risposta {#response-shapes}

Il middleware core e diversi endpoint `/v1/*` restituiscono un errore piatto:

```json
{"error":"organization rate limit exceeded"}
```

Le risorse della piattaforma Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) restituiscono un oggetto in stile OpenAI con un `code` stabile. Vedi [Errori della piattaforma Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

L'API Events del webhook (`/events/webhooks*`) restituisce `{"code":<http status>,"message":"..."}`. Vedi [Webhooks](/api-reference/webhooks#authentication-and-errors).

Gli endpoint compatibili con OpenAI mantengono un envelope compatibile con OpenAI. `POST /v1/messages` mantiene un envelope compatibile con Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Usa la [specifica OpenAPI](/openapi.yaml) per i codici di stato esatti e gli schemi di una operazione pubblica.

## Gestione dei codici di stato HTTP {#http-status-handling}

| Status | Significato tipico | Azione del client |
|---|---|---|
| `400` | Input non valido o parametro non supportato | Correggi la richiesta usando l'endpoint e lo schema del modello selezionato. |
| `401` | Credenziale mancante, non valida, revocata o scaduta | Sostituisci o ruota la credenziale; non riprovare senza modifiche. |
| `402` | La richiesta non può essere finanziata oppure è stato raggiunto un limite di spesa | Risolvi il saldo o il limite della chiave prima di riprovare. |
| `403` | La credenziale non ha i permessi, oppure un endpoint di compatibilità mappa un errore di spesa a 403 | Ispeziona l'envelope specifico dell'endpoint e usa una chiave autorizzata. |
| `404` | Il modello o la risorsa non è disponibile per il chiamante | Verifica l'ID del modello o l'ID della risorsa corrente. |
| `409` | Conflitto nello stato della risorsa | Leggi lo stato più recente prima di decidere se un retry è sicuro. |
| `422` | Input della risorsa semanticamente non valido | Correggi i valori dei campi documentati. |
| `429` | Limite di richieste al minuto dell'organizzazione o limite di concorrenza | Riprova con backoff limitato e jitter quando l'operazione è sicura da ripetere. |
| `500`, `502`, `503`, `504` | Fallimento di SandBase o upstream | Riprova solo quando l'operazione è sicura da ripetere. |

Non tutti gli endpoint documentano tutti gli status in questa tabella. La mappa delle risposte OpenAPI dell'operazione è autorevole.

## Errori di autenticazione {#authentication-errors}

I messaggi di autenticazione documentati includono:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Una chiave con scope usata fuori dal proprio scope restituisce invece `403` con un corpo annidato: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Le risorse della piattaforma Agents restituiscono lo stesso `code` nel proprio envelope.

Usa `Authorization: Bearer $SANDBASE_API_KEY` per gli endpoint standard. `POST /v1/messages` accetta anche `x-api-key`; gli endpoint Google compatibili con il protocollo documentano i propri header di chiave supportati.

Una chiave revocata non può essere riabilitata. Crea una sostituzione, aggiorna l'applicazione che la usa, verificane il funzionamento e poi rimuovi ogni riferimento residuo alla vecchia chiave.

## Limiti di frequenza {#rate-limits}

`organization rate limit exceeded` (`429`) significa che la tua organizzazione ha raggiunto il limite di richieste LLM al minuto, condiviso da tutte le sue API key. Il valore predefinito dipende dal livello del tuo account; un limite impostato da SandBase per la tua organizzazione lo sostituisce. Le richieste di immagini e quelle del modello gratuito (`:free`) hanno limiti al minuto propri; il loro messaggio `429` inizia con `Image rate limit reached` o `Free model rate limit reached` e indica il limite e il top-up che lo aumenta. Gli endpoint compatibili con il protocollo restituiscono questi errori nel proprio envelope. Vedi [Limiti di frequenza](/guides/rate-limiting#default-limits-by-account-level) per i numeri.

Se una risposta include `Retry-After`, rispettalo. Altrimenti usa un backoff esponenziale limitato con jitter. Vedi [Limiti di frequenza](/guides/rate-limiting) per i pattern di smoothing delle richieste.

Gli invii di task hanno due controlli aggiuntivi. `organization concurrency limit exceeded` (`429`) significa che la tua organizzazione ha già in corso tanti task quanti ne consente il livello del suo account; si azzera quando un task in esecuzione termina. A Bronze e Silver si applica a ogni tipo di modello su `POST /v1/run` e `/v1/api/*`, e agli invii video sugli altri endpoint. A Gold e Platinum vengono conteggiati solo i task video. `insufficient credit for estimated video cost` (`402`) significa che il costo stimato è superiore al tuo saldo più la linea di credito; fai un top-up prima di riprovare. Vedi [Limiti di concorrenza](/guides/concurrency-limits).

## Sicurezza dei retry {#retry-safety}

Usa questo ordine decisionale:

1. Determina se l'operazione ha già prodotto un effetto visibile all'esterno.
2. Non riprovare una richiesta `400`, `401`, `402`, `403`, `404` o `422` invariata.
3. Per `409`, leggi lo stato corrente della risorsa prima di riprovare.
4. Riprova le risposte `429` e transitorie `5xx` solo un numero piccolo e limitato di volte.
5. Prima di ripetere una richiesta di creazione, trigger, upload o azione esterna, conferma che l'operazione sia idempotente o che la tua applicazione possa riconciliare i duplicati.

Un ritardo adeguato è:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Errori della piattaforma Agents {#agents-platform-errors}

Agents, Sessions, Skills, connessioni MCP e Secrets restituiscono un unico envelope. Per la maggior parte dei codici, `message` è una frase fissa e sicura; `invalid_request` può contenere una breve spiegazione, ad esempio quale forma di input o opzione non è supportata. Fai branching su `code`, non su `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` è `authentication_error` per 401, `server_error` per 5xx e `invalid_request_error` altrimenti.

| HTTP | `code` | Significato | Cosa fare |
|---|---|---|---|
| 400 | `invalid_request` | Campi malformati o sconosciuti, convalida fallita o opzione non supportata | Correggi la richiesta; non riprovare senza modifiche |
| 400 | `skill_not_found` | Una Skill o una versione a cui si fa riferimento non è disponibile | Correggi `skills` dell'Agent |
| 401 | `unauthorized` | Header della chiave API mancanti, non validi o in conflitto | Controlla `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Limite di spesa della chiave o saldo dell'organizzazione esaurito | Aggiungi crediti o aumenta il limite |
| 403 | `insufficient_scope` | La chiave è limitata per ambito e non può usare le risorse Agents | Usa una chiave standard creata da Console |
| 403 | `org_disabled` | L'organizzazione non è autorizzata a eseguire Agents | Contatta il supporto |
| 404 | `not_found` | La risorsa non esiste nella tua organizzazione | Controlla l'ID |
| 409 | `conflict` | `row_version` obsoleta, uno stato che non consente la modifica, oppure un `Idempotency-Key` riutilizzato con un body diverso | Rileggi la risorsa, poi decidi |
| 409 | `session_input_pending` | Un input precedente è ancora in fase di consegna | Attendi; non reinviare con una nuova chiave |
| 409 | `session_input_expired` | L'ammissione dell'input è scaduta | Esamina la cronologia prima di inviare di nuovo |
| 409 | `session_environment_unavailable` | L'ambiente di esecuzione non è disponibile | Attendi o crea una nuova Session |
| 413 | `request_too_large` | Il body della richiesta, o la configurazione della Session congelata da esso, supera il limite di dimensione | Invia un body più piccolo; non riprovare senza modifiche |
| 429 | `quota_exceeded` | Quota Agents superata | Riprova più tardi |
| 502 | `executor_rejected`, `executor_contract_error` | Il livello di esecuzione ha rifiutato la richiesta o ha risposto in modo inatteso | Controlla la configurazione dell'Agent, poi riprova |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Una dipendenza non è temporaneamente disponibile | Riprova con backoff e lo stesso `Idempotency-Key` |

`skill_runtime_incompatible` può comparire anche; viene restituito come 503 con il messaggio `internal error`.

## Errori di streaming {#streaming-failures}

Dopo l'avvio di uno stream, un errore può arrivare nel formato stream di quel protocollo invece che come una nuova risposta HTTP. Considera lo stream incompleto, conserva qualsiasi output parziale di cui la tua applicazione abbia bisogno e riprova solo quando rigenerare la richiesta è sicuro. Non assumere che ogni provider emetta lo stesso evento terminale o lo stesso motivo di completamento.

## Debug operativo {#operational-debugging}

Registra l'endpoint, lo stato HTTP, il modello selezionato o l'ID della risorsa, il timestamp e qualsiasi identificatore sicuro della richiesta restituito dal server. Non registrare mai header di autorizzazione, API key, valori delle credenziali o contenuti sensibili del prompt.

Usa [Developer → Activities](https://www.sandbase.ai/console/activities) per ispezionare la cronologia delle richieste dell'organizzazione. Quando segnali un errore persistente, includi metadati della richiesta sanitizzati e la richiesta riproducibile più piccola possibile.

## Vedi anche {#see-also}

- [Autenticazione](/api-reference/authentication)
- [Errori e retry](/guides/error-handling)
- [Limiti di velocità](/guides/rate-limiting)
- [Guida agli errori leggibile dall'AI](/for-agents/errors)
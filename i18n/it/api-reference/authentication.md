---
i18nSource: 1ca587f67952664e
title: Autenticazione API
description: Autentica le API SandBase con token Bearer e intestazioni di chiave API compatibili con i protocolli supportati.
---

# Autenticazione {#authentication}

SandBase usa chiavi API per autenticare le richieste API pubbliche. Questa pagina illustra i metodi di integrazione supportati e le pratiche di gestione delle chiavi. L'autenticazione della Console e le sue API interne non fanno parte del contratto dell'API pubblica.

## Metodi di autenticazione {#authentication-methods}

Gli endpoint standard SandBase `/v1/*` richiedono un token Bearer. Le operazioni compatibili con Anthropic Messages e Google Gemini accettano anche le rispettive posizioni native della chiave API compatibili con gli SDK.

### Token Bearer {#bearer-token}

Includi la chiave nell'header `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Questo è il metodo standard usato dagli SDK compatibili con OpenAI.

### Anthropic Messages: header x-api-key {#anthropic-messages-x-api-key-header}

Includi la chiave nell'header `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Questo header è supportato solo da `POST /v1/messages`. Gli altri endpoint pubblici non lo estraggono; usa l'autenticazione Bearer per Chat Completions, `/v1/run` e le API delle risorse.

### Priorità {#priority}

Solo per `POST /v1/messages`, `x-api-key` ha priorità quando sono presenti entrambi gli header.

### Chiavi API compatibili con Google Gemini {#google-gemini-compatible-api-keys}

Le operazioni Gemini GenerateContent e Interactions accettano `x-goog-api-key`, `Authorization: Bearer …` o il parametro di query `key`, in quest'ordine di priorità. Preferisci un header perché le credenziali nella query string possono comparire nei log e nella cronologia del browser. Vedi [Google Gemini](/api-reference/gemini-generate-content) e [Gemini Interactions](/api-reference/gemini-interactions) per i percorsi supportati.

### Logica di estrazione {#extraction-logic}

Gli endpoint standard leggono solo `Authorization: Bearer <key>`. Il middleware di Anthropic Messages legge prima `x-api-key` e poi ricade sull'header Bearer. Le risorse della piattaforma Agents accettano `Authorization: Bearer` o `X-API-Key` (vedi sotto). Anche la [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) accetta entrambi gli header e usa l'header Bearer quando sono presenti entrambi. Se manca una credenziale supportata, viene restituito `401 Unauthorized`.

### Risorse della piattaforma Agents {#agents-platform-resources}

`/v1/agents*` (incluso `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
e `/v1/skills*` accettano la chiave in entrambi gli header:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Se vengono inviati sia `Authorization: Bearer` sia `X-API-Key`, devono contenere la stessa chiave; valori diversi restituiscono `401 unauthorized`. Anche la ripetizione di uno dei due header restituisce 401.
- `OpenAI-Beta` è opzionale. Se presente, deve essere `agents=v1`.
- Le richieste di lettura richiedono il permesso `agents.read` e quelle di scrittura richiedono `agents.write`. Le chiavi standard create dalla Console hanno entrambi. Le chiavi con scope emesse da SandBase, come le chiavi CLI Login, restituiscono `403 insufficient_scope`.
- `402 spending_limit_exceeded` significa che il limite di spesa della chiave o il saldo dell'organizzazione è esaurito.
- I fallimenti usano il [contenitore di errore Agents](/api-reference/errors#agents-platform-errors), non il formato piatto `{"error": "…"}` mostrato sotto.

## Formato della chiave API {#api-key-format}

Le nuove chiavi API create dalla Console hanno questo formato:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Componente | Descrizione |
|-----------|-------------|
| `sk-` | Prefisso standard "secret key" |
| `xxxx...` | 64 caratteri esadecimali generati da 32 byte casuali |

Le chiavi legacy `sk-sb-...` restano utilizzabili fino alla loro scadenza o revoca. I client dovrebbero trattare le chiavi come stringhe opache
anziché rifiutare una credenziale in base al suo prefisso o alla sua lunghezza.

::: warning
Non esporre mai la tua chiave API nel codice lato client, nei repository pubblici o nei log. Trattala come una password.
:::

## Crea chiavi API {#create-api-keys}

### Tramite Console {#via-console}

1. Accedi alla [SandBase Console](https://www.sandbase.ai/console)
2. Apri **Developer → API Keys**
3. Fai clic su **New key**
4. Assegna alla chiave un nome descrittivo (ad es. "Production Backend", "Development")
5. Copia subito la chiave — non verrà mostrata di nuovo

### Proprietà della chiave {#key-properties}

| Proprietà | Descrizione |
|----------|-------------|
| Nome | Etichetta leggibile per l'identificazione |
| Organizzazione | L'organizzazione a cui appartiene questa chiave |
| Abilitata | Se la chiave è attiva |
| Limite di spesa | Tetto di spesa opzionale per chiave |
| Scade il | Data di scadenza opzionale |
| Creata il | Quando la chiave è stata creata |

Le chiavi standard create dalla Console usano l'accesso a livello di organizzazione all'API pubblica documentata. Le credenziali emesse da SandBase, come le chiavi CLI Login, possono avere uno scope limitato. La Console non espone scope selezionati dall'utente per le chiavi standard.

## Ciclo di vita della chiave {#key-lifecycle}

### Rotazione {#rotation}

Per ruotare una chiave:

1. Crea una nuova chiave nella Console
2. Aggiorna la tua applicazione per usare la nuova chiave
3. Verifica che la nuova chiave funzioni in produzione
4. Revoca la vecchia chiave

::: tip
Crea sempre la nuova chiave prima di revocare quella vecchia per evitare tempi di inattività.
:::

### Revoca {#revocation}

Le chiavi revocate non possono autenticare nuove richieste. L'API restituisce `401 Unauthorized` con il messaggio:

```json
{"error":"API key has been revoked"}
```

### Scadenza {#expiration}

Le chiavi possono avere facoltativamente una data di scadenza. Le chiavi scadute restituiscono `401 Unauthorized` con il messaggio:

```json
{"error":"API key has expired"}
```

## Requisiti di autenticazione degli endpoint {#endpoint-authentication-requirements}

| Endpoint | Metodo di autenticazione | Descrizione |
|----------|-------------------------|-------------|
| `POST /v1/chat/completions` | Chiave API (Bearer) | Chat Completions |
| `POST /v1/responses` | Chiave API (Bearer) | API Responses compatibile con OpenAI |
| `POST /v1/messages` | Chiave API (Bearer o x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | Chiave API (x-goog-api-key, Bearer o query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | Chiave API (x-goog-api-key, Bearer o query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | Chiave API (Bearer o X-API-Key) | Risorse della piattaforma Agents |

La SandBase Console usa un flusso di autenticazione del browser separato. Le sue richieste interne non sono endpoint pubblici supportati e non devono essere usate dalle integrazioni.

## Isolamento dell'organizzazione {#organization-isolation}

Le chiavi API sono limitate a un'organizzazione. Quando ti autentichi con una chiave:

- Puoi accedere solo alle risorse appartenenti alla tua organizzazione
- Utilizzo e fatturazione vengono tracciati per organizzazione

## Risposte di errore {#error-responses}

| Stato HTTP | Messaggio | Causa |
|-------------|-----------|-------|
| 401 | `missing API key in Authorization header` | Nessuna chiave fornita |
| 401 | `invalid API key` | Chiave non trovata nel database |
| 401 | `API key has been revoked` | Chiave disabilitata |
| 401 | `API key has expired` | Chiave oltre la data di scadenza |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Raggiunto il limite di spesa a livello di chiave; controlla il contratto di errore documentato dell'endpoint |
| 403 | `API key is not authorized for this endpoint` | Chiave con scope usata su un endpoint fuori dal suo scope |

Questi messaggi arrivano nel corpo piatto `{"error":"<message>"}`, tranne gli errori di scope `403`. Sugli endpoint model e account
questi usano `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
sulle risorse della piattaforma Agents usano il [contenitore di errore Agents](/api-reference/errors#agents-platform-errors) con
`code` `insufficient_scope`.
## Best practice di sicurezza {#security-best-practices}

### Da fare {#do}

- **Archivia le chiavi nelle variabili d'ambiente** — Non inserire mai chiavi in modo hardcoded nel codice sorgente
- **Usa chiavi separate per ogni ambiente** — Chiavi diverse per dev, staging, produzione
- **Imposta date di scadenza** — Scegli un intervallo di rotazione appropriato per la tua policy di sicurezza
- **Monitora l'utilizzo** — Controlla la Console per attività inattese
- **Usa chiavi standard solo per i workload che necessitano di accesso pubblico alle API** — Mantieni le credenziali di CLI Login con ambito ristretto nel loro flusso gestito

### Da non fare {#don-t}

- **Non committare le chiavi nel controllo versione** — Aggiungi `.env` a `.gitignore`
- **Non condividere una chiave tra applicazioni non correlate** — Chiavi separate rendono più sicure la rotazione e la risposta agli incidenti
- **Non esporre le chiavi nel codice lato client** — Fai sempre passare tutto tramite il tuo backend
- **Non registrare le API keys** — Oscura le chiavi nei log dell'applicazione

### Esempio di variabile d'ambiente {#environment-variable-example}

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

## Limitazione della velocità per chiave {#rate-limiting-by-key}

I limiti di richiesta sono impostati per organizzazione in base al suo livello di account e sono condivisi da tutte le sue API keys, quindi crearne di più
non li aumenta. L'API non invia header con la quota residua.

Vedi [Limitazione della velocità](/guides/rate-limiting) per i dettagli sui limiti e sulla gestione delle risposte 429.
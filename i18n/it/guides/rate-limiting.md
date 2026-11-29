---
i18nSource: db83eea22d1dbfa8
title: Limiti di velocità
description: Gestisci in modo sicuro i limiti di velocità dell'API SandBase con retry limitati, jitter, code e gestione delle richieste consapevole dell'idempotenza.
---

# Limiti di frequenza {#rate-limits}

La tua organizzazione ha limiti di richieste al minuto impostati dal suo [livello di account](/guides/concurrency-limits#default-limits).
Sono condivisi da ogni chiave API nell'organizzazione e conteggiati su una finestra mobile di un minuto. I provider dei modelli upstream
possono anche restituire le proprie risposte `429 Too Many Requests`.

## Limiti predefiniti per livello di account {#default-limits-by-account-level}

Il tuo livello è determinato dal tuo più grande singolo top-up a pagamento, come descritto in [Concurrency limits](/guides/concurrency-limits#default-limits).

| Livello | Singolo top-up | Richieste LLM / min | Richieste immagini / min | Modelli gratuiti / min |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Predefinito | 120 | 20 | 30 |
| Silver | $10 o più | 600 | 60 | 60 |
| Gold | $100 o più | 2,000 | 300 | 200 |
| Platinum | $500 o più | 5,000 | 1,000 | 500 |
| Diamond | Contatta il reparto vendite | Personalizzato | Personalizzato | Personalizzato |

- **Richieste LLM** conteggiano `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, e gli endpoint Gemini `generateContent` e `streamGenerateContent`, inclusi i modelli immagine chiamati tramite Gemini `generateContent`.
- **Richieste immagini** conteggiano i modelli immagine inviati tramite `POST /v1/run`, `POST /v1/chat/completions`, e gli endpoint OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Un modello immagine chiamato tramite Chat Completions viene conteggiato sia nel limite LLM sia in quello immagini. I modelli immagine chiamati tramite Gemini `generateContent` vengono conteggiati solo nel limite LLM.
- **Modelli gratuiti** sono modelli il cui ID termina con `:free`, come `deepseek/deepseek-v4.1-flash:free`. Vengono conteggiati separatamente dal limite LLM, e si applicano entrambi. Il modello a pagamento con lo stesso ID meno `:free` non ha alcun limite per i modelli gratuiti.
- I limiti **Diamond** sono impostati per il tuo carico di lavoro con il reparto vendite di SandBase. [Contatta il reparto vendite](https://www.sandbase.ai/contact-sales) per limiti superiori a quelli Platinum.
- Un limite impostato da SandBase per la tua organizzazione sostituisce il limite LLM predefinito, sia superiore sia inferiore. Si applica anche a `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, e agli endpoint task compatibili con Volcengine e Tripo, che non hanno un limite LLM predefinito. Ogni chiave API nell'organizzazione contribuisce agli stessi limiti, quindi crearne di più non li aumenta.
- Se il tuo carico di lavoro necessita di un limite più alto, contatta il supporto SandBase con l'organizzazione, l'applicazione, il tasso costante previsto e il tasso di burst previsto.
- Gli endpoint di polling come `GET /v1/run/{id}` non vengono conteggiati.

## Gestire una risposta 429 {#handle-a-429-response}

Le risposte di rate limit generate dalla piattaforma per `/v1/*` usano un corpo di errore piatto:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

I limiti di immagini e di modelli gratuiti restituiscono un messaggio che inizia con `Image rate limit reached` o
`Free model rate limit reached` e indica il limite, il top-up che lo aumenta e, per i modelli gratuiti, il modello a pagamento
a cui passare. Gli endpoint compatibili con il protocollo restituiscono lo stesso `429` nel proprio envelope di errore,
come la forma di errore Anthropic o Google. Una risposta originata dal provider può usare la forma di errore dell'endpoint
compatibile e può includere gli header di rate limit del provider.

Gli header `Retry-After` e quelli della quota residua non sono garantiti. Se `Retry-After` è presente, rispettalo. Altrimenti, usa
exponential backoff con jitter e un numero massimo di tentativi.

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

L'SDK OpenAI supporta anche i retry integrati tramite `max_retries`. Scegli deliberatamente o i retry dell'SDK o un ciclo di retry
nell'applicazione, in modo che i retry non si moltiplichino tra i livelli.

## Ritentare solo operazioni sicure {#retry-only-safe-operations}

Una richiesta di inferenza ripetuta può creare una seconda generazione e comportare costi aggiuntivi. Ritentala solo quando la tua
applicazione accetta una rigenerazione. Non ritentare automaticamente una richiesta che modifica lo stato, a meno che l'operazione
non documenti l'idempotenza o la tua applicazione possa dimostrare che il primo tentativo non è andato a buon fine.

Per le richieste in streaming, un `429` arriva normalmente prima che lo stream inizi. Una volta che sono arrivati dei byte, tratta una disconnessione
come una generazione interrotta, invece di assumere un errore di rate limit. Conserva o scarta l'output parziale in base ai requisiti del tuo prodotto;
ricominciare crea una nuova generazione.

## Controllare il throughput {#control-throughput}

- Limita la concorrenza invece di rilasciare un batch illimitato tutto insieme.
- Metti in coda il lavoro a raffica e uniforma il tasso di invio.
- Evita richieste duplicate e memorizza nella cache i risultati riutilizzabili quando i requisiti di privacy e freschezza lo consentono.
- Usa chiavi separate per proprietà, controlli di spesa e revoca, non per aggirare i limiti della piattaforma.
- Registra endpoint, modello, stato HTTP e corpo di errore sanificato per la risoluzione dei problemi.
- Contatta il supporto SandBase quando un carico di lavoro necessita di un limite più alto di quello previsto dal suo livello di account.

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

La concorrenza non è la stessa cosa delle richieste al minuto. Regola entrambe in base alla latenza osservata e ai limiti del tuo
livello di account.

::: info Chiamate API gratuite giornaliere
Le 100 chiamate API dati gratuite giornaliere dell'organizzazione per giorno UTC sono un'agevolazione di fatturazione, non un limite di frequenza. Le chiamate oltre tale soglia vengono
fatturate per chiamata invece di essere rifiutate. Vedi [Chiamate API gratuite giornaliere](/guides/billing#daily-free-api-calls).
:::

::: tip Concorrenza
Gli invii di task sono anche limitati dal numero di task che la tua organizzazione può eseguire contemporaneamente, in base al suo livello di account:
ogni tipo di modello su `POST /v1/run` e `/v1/api/*` per Bronze e Silver, e i task video su ogni endpoint.
Quel `429` indica `organization concurrency limit exceeded` e si azzera quando un task in esecuzione termina, non su un timer. Vedi
[Concurrency limits](/guides/concurrency-limits).
:::

## Guida correlata {#related-guidance}

- [Gestione degli errori](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Riferimento agli errori API](/api-reference/errors)
- [Chiavi API](/getting-started/api-keys)
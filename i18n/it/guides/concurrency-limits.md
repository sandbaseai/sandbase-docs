---
i18nSource: 7ac5e20719822439
title: Limiti di concorrenza
description: Quante attività può eseguire contemporaneamente la tua organizzazione, come il limite scala con il livello del tuo account e come gestire 429 e 402 nelle invii video.
---

# Limiti di concorrenza {#concurrency-limits}

I limiti di concorrenza controllano quanti task la tua organizzazione può avere in corso contemporaneamente. Ogni organizzazione ha un livello dell'account, e il livello imposta il suo limite di concorrenza. Quando raggiungi il limite, le nuove submission sugli endpoint controllati qui sotto vengono rifiutate con `429` finché uno dei task in esecuzione non termina. Non vengono messe in coda.

Il limite si applica all'intera organizzazione, su tutte le API key. Quali submission vengono controllate dipende dall'endpoint:

- `POST /v1/run` e le chiamate Platform API tramite `/v1/api/{vendor}/...` vengono controllate per ogni tipo di modello, incluse le operazioni API di immagini, audio, LLM e data API, a Bronze e Silver. A Gold e Platinum vengono conteggiati solo i task video.
- Altri endpoint, come Chat Completions, Responses, Messages, OpenAI Images e gli endpoint compatibili con il protocollo di Gemini e Volcengine, controllano solo le submission video.

## Come funziona {#how-it-works}

Quando invii un task controllato, SandBase conta i task che la tua organizzazione ha attualmente in corso, cioè i task nello stato `pending` o `running`. Se quel conteggio è già al tuo limite, la submission viene rifiutata immediatamente con `429`. Non viene creato alcun task e non viene addebitato nulla.

A Bronze e Silver il conteggio copre ogni richiesta in corso nella tua organizzazione, non solo i video. Una chat completion in streaming che è ancora aperta quando invii un task controllato usa uno slot. Se la stessa organizzazione esegue chat in streaming lunghe e job video, tieni conto di tutti quando pianifichi la capacità. A Gold e Platinum vengono conteggiati solo i task video in corso.

Uno slot si libera non appena un task raggiunge uno stato finale (`completed`, `failed`, o `timeout`). Non c'è nulla da rilasciare da parte tua. Poiché gli slot si liberano quando i task terminano, non su un timer, questo `429` è diverso da un [rate limit](/guides/rate-limiting) per minuto. Aspettare un intervallo fisso non garantisce uno slot. Attendi invece che uno dei tuoi task termini.

## Limiti predefiniti {#default-limits}

Ogni nuova organizzazione parte da **Bronze**, con un limite di 2 task concorrenti. Il tuo livello aumenta automaticamente in base all'importo di un singolo top-up riuscito.

| Livello | Singolo top-up | Concorrenza |
|-------|---------------|-------------|
| Bronze | Predefinito | 2 task |
| Silver | $10 o più | 10 task |
| Gold | $100 o più | 20 video |
| Platinum | $500 o più | 100 video |
| Diamond | Contatta il team sales | Personalizzato |

- **Singolo top-up, non un totale cumulativo.** Due top-up da $60 ti mantengono a Silver. Un top-up da $100 ti porta a Gold.
- **Solo upgrade.** Un top-up successivo, più piccolo, non abbassa mai il tuo livello.
- **Solo top-up pagati.** I crediti promozionali, i crediti di registrazione e i coupon non cambiano il tuo livello.
- **Ha effetto subito.** I nuovi limiti si applicano alla tua prossima richiesta una volta che il pagamento riesce.
- **Gold e Platinum conteggiano solo i video.** Altri task in esecuzione non usano i loro slot. I limiti per minuto per le richieste LLM e immagini sono elencati in [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

## Aumentare il tuo limite {#increasing-your-limit}

Il modo più diretto per aumentare il tuo limite è un singolo top-up che raggiunga la soglia successiva nella tabella sopra.

Per più di 100 video concorrenti, o per una linea di credito mensile, [contatta il team sales](https://www.sandbase.ai/contact-sales) o scrivi a [contact@sandbase.ai](mailto:contact@sandbase.ai) riguardo al livello **Diamond**. I limiti Diamond vengono concordati con il team sales di SandBase in base al tuo carico di lavoro. Il livello viene configurato dal team SandBase e non viene mai modificato dai top-up.

## Controllo del credito sulle submission video {#credit-check-on-video-submissions}

Insieme al controllo di concorrenza, SandBase stima il costo di ogni task video prima di accettarlo. Se la stima è superiore al credito disponibile (saldo più eventuale linea di credito), la submission viene rifiutata con `402`. Non viene creato alcun task e non viene addebitato nulla.

- Ogni submission viene controllata rispetto al tuo saldo attuale. I task ancora in esecuzione non sono stati ancora addebitati, quindi lascia margine quando invii più video contemporaneamente.
- Se il prezzo di un modello dipende da un output che esiste solo dopo l'esecuzione, il costo non può essere stimato in anticipo. La submission viene accettata e fatturata normalmente quando il task termina.

## Gestione degli errori di concorrenza {#handling-concurrency-errors}

### 429: limite di concorrenza raggiunto {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Nessun header `Retry-After` viene inviato. Il limite è noto in anticipo, quindi l'approccio più affidabile è non superarlo mai. Limita lato client il numero di task video che hai in flight e invia il successivo solo dopo che uno precedente è terminato:

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

Se continui a ricevere un `429`, ad esempio perché anche un altro servizio nella stessa organizzazione sta inviando richieste, fai backoff e riprova. Usa un exponential backoff con jitter e rinuncia dopo un numero limitato di tentativi invece di riprovare in un ciclo serrato.

### 402: credito insufficiente per questo video {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Non riprovare. Ricarica il credito, oppure scegli una durata più breve o una risoluzione più bassa che costi meno.

### API compatibili {#compatible-apis}

Gli endpoint compatibili con il protocollo restituiscono questi errori nel loro formato nativo. Ad esempio, l'endpoint compatibile con Volcengine `/api/v3/contents/generations/tasks` restituisce `RateLimitExceeded` per `429` e `AccountOverdueError` per `402`.

## Correlati {#related}

- [Rate limits](/guides/rate-limiting): limiti di richiesta per minuto
- [Pricing](/guides/billing): crediti e top-up
- [Errors](/api-reference/errors): tutti i codici di errore
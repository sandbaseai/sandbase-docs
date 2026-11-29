---
i18nSource: 9b70935eb68b9dc1
title: Prezzi e utilizzo
description: Trova i prezzi attuali dei modelli, controlla i costi delle attività e gestisci in sicurezza la fatturazione di SandBase.
---

# Prezzi e utilizzo {#pricing-and-usage}

SandBase utilizza una fatturazione pay-as-you-go. La disponibilità dei modelli, le formule di prezzo, i moltiplicatori della cache e gli addebiti specifici per funzionalità possono cambiare in modo indipendente, quindi le integrazioni dovrebbero leggere i metadati live invece di affidarsi a tabelle dei prezzi copiate.

## Chiamate API giornaliere gratuite {#daily-free-api-calls}

Ogni organizzazione riceve 100 chiamate API dati gratuite (ricerca, social, scraping, e-commerce, finanza) per giorno UTC. Il contingente è condiviso da tutte le API dati idonee e da tutte le chiavi dell'organizzazione, e si azzera alle 00:00 UTC. Gli LLM e i modelli media non sono idonei. Anche alcune API dati non sono idonee: quelle più costose o con prezzo basato su formula, come alcuni endpoint batch, endpoint crawl, Xiaohongshu PGY e le route `kol-*` di Douyin Xingtu, vengono fatturate dalla prima chiamata. Per verificare uno strumento, esegui `sandbase_inspect`: gli strumenti idonei riportano `pricing.free_quota`, mentre gli strumenti senza questo campo sono sempre fatturati.

- Le chiamate entro il contingente non vengono addebitate, e un'organizzazione con saldo zero può comunque usarle.
- Dopo la 100ª chiamata, le chiamate idonee continuano a funzionare e vengono fatturate per chiamata al prezzo mostrato dallo strumento. Non vengono rifiutate né limitate dalla rate limit perché il contingente è esaurito.
- Le chiamate non utilizzate non vengono riportate al giorno successivo.

In [Strumenti MCP di SandBase](/setup/), `sandbase_inspect` contrassegna gli strumenti idonei con `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` restituisce il contingente di oggi come `free_api_quota` con
`daily_limit`, `used_today`, `remaining` e `resets_at`; `used_today` e `remaining` vengono omessi quando il conteggio è
temporaneamente non disponibile. Dopo la chiusura di un'esecuzione, `sandbase_run` e `sandbase_run_get` riportano `free_quota_status`:
`free` (coperto dal contingente), `overage` (fatturato dopo l'esaurimento del contingente) o `degraded` (non addebitato
perché il conteggio del contingente non era disponibile).

## Gestisci la fatturazione nella Console {#manage-billing-in-the-console}

Usa **Developer → Billing** per visualizzare il saldo, acquistare crediti, configurare il top-up automatico, riscattare coupon e gestire le impostazioni di fatturazione disponibili per la tua
organizzazione. Apri **Developer → Activities → Usage** per i riepiloghi a livello di organizzazione di richieste, token e costi.

::: info Confine dell'API pubblica
Gli endpoint di saldo, top-up, export di fatturazione e utilizzo a livello di organizzazione non fanno attualmente parte dell'API pubblica supportata.
Non automatizzare le richieste di rete della Console né fare affidamento su route interne della Console.
:::

## Leggi i prezzi correnti del modello {#read-current-model-pricing}

Per prima cosa scopri un modello abilitato:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Poi richiedi la sua scheda completa del modello:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

L'endpoint di elenco è ottimizzato per la scoperta e omette intenzionalmente i prezzi dettagliati di token, cache e reasoning.
Leggi i prezzi dettagliati del modello selezionato da `model_card` nella risposta di dettaglio. Non esiste una formula universale
che si applichi a ogni LLM, modello media, modello di embedding o capacità API.

## Controlla il costo registrato di un task {#check-one-task-s-recorded-cost}

Quando un'operazione restituisce un ID task, interroga il relativo record di settlement:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

La risposta distingue il `cost` corrente da `estimated_cost` e indica se il settlement è definitivo. Non usare `cost` per la riconciliazione
di fatturazione finché `settled` non è `true`. I record dei task sono dati operativi di lookup, non un libro contabile.
Usa i record di fatturazione e le esportazioni CSV disponibili in **Developer → Activities → Usage** per la riconciliazione e per i record a lungo termine.

## Pratiche di controllo dei costi {#cost-control-practices}

- Recupera la scheda del modello corrente prima di avviare un nuovo carico di lavoro.
- Controlla `capability_tags`, `supported_modes` e `unified_schema`; le alternative più economiche sono utili solo quando supportano il comportamento richiesto in input e output.
- Limita il contesto del prompt non necessario e imposta un limite appropriato ai token di output quando il modello selezionato lo supporta.
- Considera la cache come specifica del modello. Controlla la scheda del modello e i campi di utilizzo restituiti invece di presumere uno sconto valido per tutto il provider.
- Registra gli ID task solo per la ricerca del costo del task; per il lavoro asincrono `/v1/run`, registra l'ID run opaco restituito e interroga `GET /v1/run/{id}` solo mentre lo stato è `pending` o `running`.
- Usa i controlli di spesa esposti nella Console per la tua organizzazione.

## Errori di pagamento {#payment-errors}

Un'operazione API può restituire HTTP `402` quando l'organizzazione non può finanziare la richiesta. Gli envelope di errore variano in base alla superficie di compatibilità dell'API, quindi gestisci lo stato HTTP e l'oggetto di errore documentato invece di confrontare una singola stringa di messaggio. Dopo aver risolto la fatturazione nella Console, riprova in base alle regole di idempotenza e recupero dell'operazione.

Le submission video vengono inoltre controllate rispetto al loro costo stimato prima di iniziare. Un singolo top-up di $10 o più
aumenta il livello del tuo account, consentendo l'esecuzione simultanea di più task e più richieste al minuto. Vedi
[Limiti di concorrenza](/guides/concurrency-limits) e [Limiti di rate limit](/guides/rate-limiting).

Vedi [Modelli e prezzi](/for-agents/models), [Costo del task](/api-reference/tasks/cost) e
[Errori](/api-reference/errors) per i contratti pubblici correnti.
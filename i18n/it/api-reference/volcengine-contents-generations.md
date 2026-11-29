---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Genera video Seedance 2.0 e 2.5 tramite il protocollo task Volcengine Ark Contents Generations, inclusi input, polling, fatturazione e Asset multimediali.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Invia un task video Seedance. Un invio riuscito restituisce HTTP 200 e un id task SandBase.
  groups:
    - title: Corpo della richiesta
      fields:
        - name: model
          type: string
          required: true
          description: "Identificatore del modello supportato: bytedance/seedance/2.0-official o bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Testo digitato e input multimediali opzionali. Le forme degli elementi vengono validate dal modello.
        - name: duration
          type: integer
          required: false
          description: Inoltrato al modello senza modifiche. Si applica la validazione del modello.
        - name: resolution
          type: string
          required: false
          description: Inoltrato al modello senza modifiche. Si applica la validazione del modello.
        - name: ratio
          type: string
          required: false
          description: Inoltrato al modello senza modifiche. Si applica la validazione del modello.
        - name: generate_audio
          type: boolean
          required: false
          description: Inoltrato al modello senza modifiche. Richiedi audio generato quando supportato.
  examples:
    - label: Text to video
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "bytedance/seedance/2.0-official",
            "content": [{"type": "text", "text": "A paper boat crossing a rain puddle"}],
            "duration": 5,
            "resolution": "720p"
          }'
  response:
    status: 200 OK
    code: '{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }'
---

<ApiReferencePage />

## Guida a Seedance {#seedance-guide}

Seedance genera video da testo, frame iniziali e finali, e riferimenti multimodali come immagini, video e audio. Usalo per qualsiasi cosa, da una semplice clip text-to-video a una ripresa diretta che segue un soggetto visivo, il movimento della camera e la colonna sonora.

La generazione è asincrona. Invia un task, poi esegui il polling finché non raggiunge uno stato terminale.

## Scegliere un modello {#choosing-a-model}

| `model` | Ideale per | Risoluzioni di output |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | Consegna a 1080p e massima risoluzione di output disponibile | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | Generazione a costo inferiore quando 480p o 720p sono sufficienti | 480p, 720p |

Entrambi i modelli accettano lo stesso input multimodale e supportano i flussi di lavoro text-to-video, image-to-video e riferimenti multimodali in un’unica forma di richiesta. Scegli `2.0-official` quando 480p o 720p soddisfano le tue esigenze e vuoi l’opzione a prezzo inferiore. Scegli `2.5-official` quando hai bisogno di 1080p.

## Riferimento API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

L’elenco dei task e l’annullamento o l’eliminazione di un task non sono supportati. Conserva l’`id` del task restituito per recuperare il risultato.

Autentica ogni richiesta con la stessa API key usata per creare il task:

```
Authorization: Bearer $SANDBASE_API_KEY
```

Il valore `model` deve corrispondere a uno dei nomi in [Scegliere un modello](#scegliere-un-modello). Il polling è il modo supportato per ricevere i risultati; non fare affidamento su `callback_url` per questo endpoint.

## Avvio rapido {#quickstart}

Invia un task:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "A slow cinematic push across an alpine lake at sunrise"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5,
    "generate_audio": true
  }'
```

```json
{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }
```

Esegui il polling del task con quell’id ogni 5-10 secondi finché `status` non è `succeeded`, `failed`, `expired` o `cancelled`:

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/158d2649-e01d-45b9-b88a-ef3c450c601c \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "158d2649-e01d-45b9-b88a-ef3c450c601c",
  "model": "bytedance/seedance/2.5-official",
  "status": "succeeded",
  "created_at": 1787059000,
  "updated_at": 1787059150,
  "content": { "video_url": "https://media.sandbase.ai/files/158d2649.../0.mp4" },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

Il video generato è disponibile in `content.video_url`.

## Scegli un flusso di input {#choose-an-input-workflow}

L’API supporta sette flussi di input comuni. Ogni elemento in `content` ha un `type`; la combinazione dei tipi di elemento e dei ruoli seleziona il flusso di lavoro:

| Obiettivo | Combinazione `content` | Usalo quando |
| --- | --- | --- |
| Da testo a video | Text | La scena può essere descritta interamente nel prompt |
| Anima un frame iniziale | Text (opzionale) + image con `first_frame` | Il primo frame deve corrispondere a un’immagine fornita |
| Transizione tra due frame | Text (opzionale) + `first_frame` + `last_frame` | La ripresa richiede un inizio e una fine controllati |
| Segui un riferimento visivo | Text (opzionale) + image con `reference_image` | Un soggetto, prodotto, costume o stile visivo deve rimanere riconoscibile |
| Segui il movimento o il linguaggio della camera | Text (opzionale) + video con `reference_video` | Movimento, timing, ritmo di montaggio o movimento della camera provengono da una clip di riferimento |
| Aggiungi un riferimento audio | Text/image/video + audio con `reference_audio` | Dialogo, musica, voce o sound design devono guidare il risultato |
| Direzione multimodale completa | Text + image + video + riferimenti audio | Asset diversi controllano aspetto, movimento e suono in un’unica ripresa |

L’audio non può essere autonomo. Ogni richiesta che include un elemento audio deve includere anche almeno un elemento text, image o video.

### Forme degli elementi content {#content-item-shapes}

```json
{ "type": "text", "text": "A puppy running across a sunlit lawn" }
```

```json
{ "type": "image_url", "image_url": { "url": "https://example.com/ref.jpg" }, "role": "reference_image" }
```

```json
{ "type": "video_url", "video_url": { "url": "https://example.com/ref.mp4" }, "role": "reference_video" }
```

```json
{ "type": "audio_url", "audio_url": { "url": "https://example.com/bgm.mp3" }, "role": "reference_audio" }
```

`role` indica come il modello deve usare l’asset:

| Asset | `role` | Effetto |
| --- | --- | --- |
| Image | `first_frame` | Usa l’immagine come frame iniziale |
| Image | `last_frame` | Usa l’immagine come frame finale; includi un `first_frame` nella stessa richiesta |
| Image | `reference_image` | Prendi come riferimento il soggetto, la composizione, il prodotto, il costume o lo stile visivo |
| Video | `reference_video` | Prendi come riferimento il movimento, il lavoro di camera, il timing o il ritmo di montaggio |
| Audio | `reference_audio` | Prendi come riferimento voce, dialogo, musica o sound design |

Gli elementi Image accettano sia un URL pubblico sia un valore inline `data:image/...;base64,...`. I riferimenti Video e audio dovrebbero usare URL pubblici che il modello può scaricare.

Includere qualsiasi elemento `video_url` mette la richiesta in modalità video-to-video, che modifica il rate dei token. Vedi
[Billing](#billing).

## Ricette comuni {#common-recipes}

Gli esempi qui sotto mostrano i body delle richieste. Invia uno qualsiasi di essi all’endpoint create-task mostrato in [Avvio rapido](#avvio-rapido).

### Anima un frame iniziale {#animate-a-first-frame}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "The woman slowly looks up and smiles as the camera gently pushes in"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 5,
  "generate_audio": true
}
```

### Crea una transizione da primo a ultimo frame {#create-a-first-to-last-frame-transition}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "A smooth transition from a bright afternoon into a neon-lit night"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"},
    {"type": "image_url", "image_url": {"url": "https://example.com/last-frame.jpg"}, "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 6
}
```

### Dirigi una ripresa con riferimenti di immagine, video e audio {#direct-a-shot-with-image-video-and-audio-references}

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "First-person fruit tea commercial, camera pushes in on the layered foam"},
      {"type": "image_url", "image_url": {"url": "https://example.com/ref.jpg"}, "role": "reference_image"},
      {"type": "video_url", "video_url": {"url": "https://example.com/ref.mp4"}, "role": "reference_video"},
      {"type": "audio_url", "audio_url": {"url": "https://example.com/bgm.mp3"}, "role": "reference_audio"}
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 11
  }'
```

Usa il prompt per assegnare a ogni riferimento un compito chiaro: per esempio, “mantieni l’aspetto del prodotto dall’immagine, usa il movimento della camera dal video e segui il ritmo dell’audio.” Questo è più affidabile che chiedere a ogni asset di controllare l’intero risultato.

## Scrivere un prompt efficace {#writing-an-effective-prompt}

Un prompt pratico di solito segue quest’ordine:

1. **Soggetto** — chi o cosa appare nella ripresa.
2. **Azione** — cosa cambia o si muove.
3. **Scena** — luogo, ora del giorno, meteo e dettagli circostanti.
4. **Stile visivo** — cinematografico, documentaristico, spot di prodotto, animazione e così via.
5. **Camera** — inquadratura, sensazione dell’obiettivo, movimento della camera e tagli.
6. **Suono** — dialogo, ambiente, musica o effetti quando `generate_audio` è abilitato.

Sii esplicito su ciò che deve rimanere stabile. Per esempio: “L’etichetta del prodotto rimane leggibile, la camera fa un solo lento push-in, nessun taglio di scena, tono naturale della stanza.” Quando sono presenti più riferimenti, descrivi quale qualità visiva o di movimento prendere da ciascuno di essi.
## Opzioni di output {#output-options}

| Parametro | Tipo | Predefinito | Valori |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` non supporta `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` sceglie un rapporto dall'input e dal prompt |
| `duration` | integer | `5` | Da 4 a 15 secondi, oppure `-1` per lasciare che il modello scelga all'interno dell'intervallo supportato |
| `generate_audio` | boolean | `true` | Genera voce sincronizzata, effetti sonori e musica di sottofondo |
| `seed` | integer | `-1` | Da `-1` a `2^32-1`. Lo stesso prompt e seed producono output simili, non identici |
| `watermark` | boolean | `false` | Aggiunge una filigrana generata dall'AI nell'angolo in basso a destra |
| `tools` | array | `[]` | `[{"type": "web_search"}]` abilita la ricerca web durante la pianificazione della scena |

### Controllo del task {#task-control}

| Parametro | Tipo | Predefinito | Note |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Timeout del task in secondi, da 3600 a 259200. Un task che supera questo valore diventa `expired` |
| `service_tier` | string | `default` | Questi modelli non supportano `flex` |
| `safety_identifier` | string | — | Identificatore opaco dell'utente finale, lungo al massimo 64 caratteri. Invia un hash, non dati personali grezzi |

### Dimensione del frame {#frame-size}

`resolution` e `ratio` insieme determinano le dimensioni in pixel:

| Risoluzione | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Stato del task {#task-status}

| `status` | Significato | Cosa fare |
| --- | --- | --- |
| `queued` | Accettato, in attesa di avvio | Continua a fare polling ogni 5-10 secondi |
| `running` | Generazione in corso | Continua a fare polling |
| `succeeded` | Completato | Scarica `content.video_url` |
| `failed` | Rifiutato dalla revisione dei contenuti, oppure il modello ha generato un errore | Leggi `error.message`. Modifica il prompt prima di riprovare |
| `expired` | Ha superato `execution_expires_after` | Invia di nuovo |
| `cancelled` | Terminato prima dell'inizio della generazione | Invia di nuovo |

### Campi del task {#task-fields}

| Campo | Tipo | Note |
| --- | --- | --- |
| `id` | string | L'id del task restituito alla submit |
| `model` | string | Il valore `model` che hai inviato |
| `status` | string | Vedi sopra |
| `created_at` | integer | Secondi Unix |
| `updated_at` | integer | Secondi Unix. È uguale a `created_at` finché il task non termina |
| `content` | object | Vuoto finché il task non ha successo. Contiene `video_url` generato |
| `usage` | object | Conteggi dei token. Vedi [Fatturazione](#billing) |
| `error` | object | Presente per `failed` ed `expired`. Contiene `code` e `message` |

### Flusso Python completo {#complete-python-flow}

```python
import os
import time

import requests

BASE_URL = "https://api.sandbase.ai/api/v3/contents/generations/tasks"
HEADERS = {
    "Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}",
    "Content-Type": "application/json",
}

task = requests.post(
    BASE_URL,
    headers=HEADERS,
    json={
        "model": "bytedance/seedance/2.5-official",
        "content": [
            {
                "type": "text",
                "text": "A quiet shoreline at sunrise, gentle waves, one slow camera push-in",
            }
        ],
        "ratio": "16:9",
        "resolution": "720p",
        "duration": 5,
        "generate_audio": True,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    print(data["status"])

    if data["status"] == "succeeded":
        print(data["content"]["video_url"])
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## Fatturazione {#billing}

Questi modelli fatturano in base a `usage.completion_tokens`, che il task riporta quando termina. La tariffa dei token dipende da due
dimensioni:

- **Se l'input include video.** Le richieste video-to-video, cioè qualsiasi elemento `content` di tipo `video_url`, vengono fatturate a
  una tariffa inferiore rispetto al text-to-video.
- **Risoluzione di output.** Per `2.5-official`, 1080p ha una tariffa più alta di 480p e 720p. La tariffa di `2.0-official` non varia
  in base alla risoluzione.

`usage` riporta `completion_tokens` e `total_tokens`, che al momento sono uguali. È vuoto mentre il task è in esecuzione.
Consulta la tua [cronologia dell'account](/api-reference/account/history) per gli addebiti effettivi e la
[guida ai prezzi](/guides/billing) per le tariffe attuali.

## Errori {#errors}

Una richiesta non valida restituisce immediatamente un errore. Un errore in fase di generazione appare nel task dopo il polling. Entrambi usano un
oggetto `error` con un `code` leggibile dalla macchina e un `message` leggibile dall'uomo:

```json
{ "error": { "code": "InvalidParameter", "message": "model is required", "type": "BadRequest" } }
```

| HTTP | `code` | `type` |
| --- | --- | --- |
| 400 | `InvalidParameter` | `BadRequest` |
| 401 | `AuthenticationError` | `Unauthorized` |
| 403 | `PermissionDenied` | `Forbidden` |
| 404 | `ResourceNotFound` | `NotFound` |
| 429 | `RateLimitExceeded` | `TooManyRequests` |
| 500 | `InternalServiceError` | `InternalServerError` |
| 503 | `InternalServiceError` | `ServiceUnavailable` |

Passaggi comuni di recupero:

| Risultato | Cosa provare |
| --- | --- |
| `400 InvalidParameter` | Controlla il nome del modello, i contenuti richiesti, i ruoli, la risoluzione, la durata e gli URL delle risorse |
| Stato del task `failed` con un errore di revisione dei contenuti | Riscrivi il prompt o sostituisci la risorsa di riferimento segnalata prima di inviare di nuovo |
| Stato del task `expired` | Invia un nuovo task; valuta un `execution_expires_after` più lungo per clip ad alta risoluzione o lunghe |
| `429 RateLimitExceeded` | La tua organizzazione ha raggiunto il limite di concorrenza video o un limite al minuto; vedi [Limiti di concorrenza](/guides/concurrency-limits). Attendi che un task in esecuzione termini, oppure riprova con backoff esponenziale |
| `503 ServiceUnavailable` | Riprova la stessa richiesta dopo un breve ritardo |
## Usa Asset multimediali registrati {#use-registered-media-assets}

SandBase espone il protocollo Asset ufficialmente compatibile all’indirizzo `/v1/assets`. La richiesta Asset e il riferimento `asset://`
restituito seguono il protocollo ufficiale, e il riferimento viene passato invariato nella richiesta nativa ByteDance Contents
Generations. Sia
`bytedance/seedance/2.5-official` sia `bytedance/seedance/2.0-official` accettano quel riferimento
dove normalmente accettano un URL HTTP(S) pubblico.

Il flusso di lavoro completo è:

1. Registra un URL multimediale raggiungibile con `POST /v1/assets`.
2. Interroga `GET /v1/assets/{external_id}` finché il provider non segnala che l’Asset è utilizzabile.
3. Inserisci il `asset_url` restituito in un elemento `content` di Seedance e invia il task di generazione.

### Operazioni Asset ufficialmente compatibili {#official-compatible-asset-operations}

| Metodo | Percorso | Scopo |
| --- | --- | --- |
| `POST` | `/v1/assets` | Registra un URL multimediale raggiungibile e ricevi un riferimento `asset://` ufficialmente compatibile |
| `GET` | `/v1/assets/{external_id}` | Leggi lo stato del provider e ottieni l’URL di anteprima/download corrente |

L’API pubblica espone attualmente registrazione e lookup. I gruppi di Asset, l’elenco, la rinomina, l’aggiornamento e la
eliminazione non sono operazioni pubbliche. Gli Asset appartengono all’organizzazione associata alla chiave API.

### Passo 1: registra l’Asset {#step-1-register-the-asset}

Invia l’URL raggiungibile a `POST /v1/assets`. `asset_type` è case-sensitive e deve essere `Image`, `Video` o `Audio`:

```bash
curl -X POST https://api.sandbase.ai/v1/assets \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/product-reference.png",
    "asset_type": "Image",
    "name": "Product reference"
  }'
```

Salva `asset_url` dalla risposta:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Il valore dopo `asset://` è l’`external_id` usato dall’operazione di lookup ufficialmente compatibile.

### Passo 2: verifica la disponibilità {#step-2-check-readiness}

Interroga l’Asset con l’`external_id`, senza il prefisso `asset://`:

```bash
curl https://api.sandbase.ai/v1/assets/asset-20260710150403-hx4hf \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "external_id": "asset-20260710150403-hx4hf",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "status": "Active",
  "asset_type": "Image",
  "name": "Product reference",
  "download_url": "https://media.example.com/current-signed-url",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Tratta `status` come un valore aperto del provider, non come un enum esaustivo. Attendi che il provider segnali uno
stato utilizzabile prima di inviare il task di generazione; un valore pronto comune è `Active`. `download_url` è gestito dal provider e
può essere vuoto durante l’elaborazione. Interroga di nuovo l’Asset quando ti serve un URL di anteprima corrente. Continua a usare il
`asset_url` persistente nelle richieste Seedance invece di copiare `download_url`.

### Passo 3: genera con l’Asset {#step-3-generate-with-the-asset}

Inserisci `asset_url` nel campo URL che corrisponde al tipo di media. Questo esempio usa l’immagine registrata come riferimento
visivo:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {
        "type": "text",
        "text": "Create a cinematic product shot. Keep the bottle shape and label from the reference image."
      },
      {
        "type": "image_url",
        "image_url": {"url": "asset://asset-20260710150403-hx4hf"},
        "role": "reference_image"
      }
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 5,
    "generate_audio": true
  }'
```

La risposta di creazione restituisce un task `id`. Esegui il polling di
`GET /api/v3/contents/generations/tasks/{task_id}` come descritto nella pagina del modello selezionato.

### Scegli l’elemento content e il ruolo {#choose-the-content-item-and-role}

| Tipo di Asset | `content[].type` | Campo URL | Ruolo supportato | Usalo per |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Inizia il video da questo frame esatto |
| Image | `image_url` | `image_url.url` | `last_frame` | Termina su questo frame; includi un `first_frame` nella stessa richiesta |
| Image | `image_url` | `image_url.url` | `reference_image` | Conserva un soggetto, prodotto, composizione, costume o stile visivo |
| Video | `video_url` | `video_url.url` | `reference_video` | Segui movimento, timing, ripresa o ritmo di montaggio |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Segui voce, dialogo, musica o sound design |

L’audio non può essere l’unico input. Combina un Asset `reference_audio` con testo, un’immagine o un video. Qualsiasi richiesta che
contiene un `video_url` usa la tariffa di fatturazione video-to-video.

#### Esempio di Asset Video {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Esempio di Asset Audio {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### URL diretto o riferimento `asset://`? {#direct-url-or-asset-reference}

| Input | Ideale quando | Compromesso |
| --- | --- | --- |
| URL HTTP(S) pubblico | Il media è già ospitato e viene usato una sola volta | Percorso più rapido, ma l’URL deve rimanere raggiungibile durante l’invio del task e il fetch del provider |
| Riferimento `asset://` | Il media viene riutilizzato tramite il protocollo Asset ufficiale | Aggiunge un passaggio di registrazione/disponibilità, poi fornisce un riferimento persistente per task Seedance successivi |

Per i parametri della richiesta, il polling, gli stati dei task e la fatturazione, vedi la [guida Seedance](#seedance-guide) sopra.

## Risorse ufficiali ByteDance {#official-bytedance-resources}
- [Documentazione sulla generazione video Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [API per creare task di generazione contents](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Guida al prompting di Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)
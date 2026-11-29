---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Generiere Seedance 2.0- und 2.5-Videos über das Volcengine Ark Contents Generations-Task-Protokoll, einschließlich Eingaben, Polling, Abrechnung und Media-Assets.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Sende einen Seedance-Video-Task. Eine erfolgreiche Übermittlung gibt HTTP 200 und eine SandBase-Task-ID zurück.
  groups:
    - title: Request body
      fields:
        - name: model
          type: string
          required: true
          description: "Unterstützte Modellkennung: bytedance/seedance/2.0-official oder bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Eingegebener Text und optionale Medieneingaben. Die Form der Elemente wird vom Modell validiert.
        - name: duration
          type: integer
          required: false
          description: Unverändert an das Modell weitergeleitet. Die Modellvalidierung gilt.
        - name: resolution
          type: string
          required: false
          description: Unverändert an das Modell weitergeleitet. Die Modellvalidierung gilt.
        - name: ratio
          type: string
          required: false
          description: Unverändert an das Modell weitergeleitet. Die Modellvalidierung gilt.
        - name: generate_audio
          type: boolean
          required: false
          description: Unverändert an das Modell weitergeleitet. Fordere generiertes Audio an, wenn unterstützt.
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

## Seedance-Anleitung {#seedance-guide}

Seedance generiert Video aus Text, Start- und Endframes sowie multimodalen Referenzen wie Bildern, Video und
Audio. Verwende es für alles von einem einfachen Text-zu-Video-Clip bis hin zu einer inszenierten Aufnahme, die einem
visuellen Motiv, einer Kamerabewegung und einem Soundtrack folgt.

Die Generierung erfolgt asynchron. Sende eine Aufgabe ab und frage sie dann ab, bis sie einen terminalen Status erreicht.

## Ein Modell auswählen {#choosing-a-model}

| `model` | Am besten für | Ausgabeauflösungen |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | 1080p-Auslieferung und höchste verfügbare Ausgabeauflösung | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | Kostengünstigere Generierung, wenn 480p oder 720p ausreicht | 480p, 720p |

Beide Modelle akzeptieren dieselben multimodalen Eingaben und unterstützen Text-zu-Video-, Bild-zu-Video- und
multimodale Referenz-Workflows in einer einzigen Request-Struktur. Wähle `2.0-official`, wenn 480p oder 720p deinen
Anforderungen entspricht und du die günstigere Option möchtest. Wähle `2.5-official`, wenn du 1080p benötigst.

## API-Referenz {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Das Auflisten von Aufgaben sowie das Abbrechen oder Löschen einer Aufgabe werden nicht unterstützt. Speichere die
zurückgegebene Aufgaben-`id`, um das Ergebnis abzurufen.

Authentifiziere jede Anfrage mit demselben API-Schlüssel, der zum Erstellen der Aufgabe verwendet wurde:

```
Authorization: Bearer $SANDBASE_API_KEY
```

Der `model`-Wert muss mit einem der Namen unter [Ein Modell auswählen](#ein-modell-auswählen) übereinstimmen. Das
Abfragen ist der unterstützte Weg, um Ergebnisse zu erhalten; verlasse dich für diesen Endpunkt nicht auf `callback_url`.

## Schnellstart {#quickstart}

Sende eine Aufgabe ab:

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

Frage die Aufgabe mit dieser id alle 5 bis 10 Sekunden ab, bis `status` `succeeded`, `failed`, `expired` oder
`cancelled` ist:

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

Das generierte Video ist unter `content.video_url` verfügbar.

## Einen Eingabe-Workflow auswählen {#choose-an-input-workflow}

Die API unterstützt sieben gängige Eingabe-Workflows. Jedes Element in `content` hat einen `type`; die Kombination aus
Elementtypen und Rollen wählt den Workflow aus:

| Ziel | `content`-Kombination | Verwende es, wenn |
| --- | --- | --- |
| Text zu Video | Text | Die Szene kann vollständig im Prompt beschrieben werden |
| Ein Startframe animieren | Text (optional) + Bild mit `first_frame` | Der erste Frame muss mit einem bereitgestellten Bild übereinstimmen |
| Übergang zwischen zwei Frames | Text (optional) + `first_frame` + `last_frame` | Die Aufnahme braucht einen kontrollierten Anfang und ein kontrolliertes Ende |
| Einer visuellen Referenz folgen | Text (optional) + Bild mit `reference_image` | Ein Motiv, Produkt, Kostüm oder visueller Stil soll erkennbar bleiben |
| Bewegung oder Kamerasprache folgen | Text (optional) + Video mit `reference_video` | Bewegung, Timing, Schnitt-Rhythmus oder Kamerabewegung stammen aus einem Referenzclip |
| Eine Audio-Referenz hinzufügen | Text/Bild/Video + Audio mit `reference_audio` | Dialog, Musik, Stimme oder Sounddesign sollen das Ergebnis leiten |
| Vollständige multimodale Regie | Text + Bild + Video- und Audio-Referenzen | Verschiedene Assets steuern Aussehen, Bewegung und Ton in einer Aufnahme |

Audio kann nicht allein stehen. Jede Anfrage, die ein Audio-Element enthält, muss auch mindestens ein Text-, Bild- oder
Video-Element enthalten.

### Formen von Content-Elementen {#content-item-shapes}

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

`role` sagt, wie das Modell das Asset verwenden soll:

| Asset | `role` | Wirkung |
| --- | --- | --- |
| Bild | `first_frame` | Verwende das Bild als Startframe |
| Bild | `last_frame` | Verwende das Bild als Endframe; füge in derselben Anfrage ein `first_frame` hinzu |
| Bild | `reference_image` | Beziehe dich auf Motiv, Komposition, Produkt, Kostüm oder visuellen Stil |
| Video | `reference_video` | Beziehe dich auf Bewegung, Kameraführung, Timing oder Schnitt-Rhythmus |
| Audio | `reference_audio` | Beziehe dich auf Stimme, Dialog, Musik oder Sounddesign |

Bildelemente akzeptieren entweder eine öffentliche URL oder einen Inline-Wert `data:image/...;base64,...`. Video- und
Audio-Referenzen sollten öffentliche URLs verwenden, die das Modell herunterladen kann.

Wenn irgendein `video_url`-Element enthalten ist, wird die Anfrage in den Video-zu-Video-Modus versetzt, was die
Token-Rate verändert. Siehe [Abrechnung](#abrechnung).

## Häufige Rezepte {#common-recipes}

Die folgenden Beispiele zeigen Request-Bodies. Sende eines davon an den Create-Task-Endpunkt, der im
[Schnellstart](#schnellstart) gezeigt wird.

### Einen ersten Frame animieren {#animate-a-first-frame}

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

### Einen Übergang vom ersten zum letzten Frame erstellen {#create-a-first-to-last-frame-transition}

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

### Eine Aufnahme mit Bild-, Video- und Audio-Referenzen inszenieren {#direct-a-shot-with-image-video-and-audio-references}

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

Verwende den Prompt, um jeder Referenz eine klare Aufgabe zuzuweisen: zum Beispiel „behalte das Produktbild aus dem
Bild bei, verwende die Kamerabewegung aus dem Video und folge dem Timing des Audios.“ Das ist zuverlässiger, als jedes
Asset das gesamte Ergebnis steuern zu lassen.

## Einen wirksamen Prompt schreiben {#writing-an-effective-prompt}

Ein praktischer Prompt folgt meist dieser Reihenfolge:

1. **Motiv** — wer oder was in der Aufnahme erscheint.
2. **Aktion** — was sich verändert oder bewegt.
3. **Szene** — Ort, Tageszeit, Wetter und umgebende Details.
4. **Visueller Stil** — filmisch, dokumentarisch, Produktwerbung, Animation und so weiter.
5. **Kamera** — кадrierung, Objektivgefühl, Kamerabewegung und Schnitte.
6. **Ton** — Dialog, Atmosphäre, Musik oder Effekte, wenn `generate_audio` aktiviert ist.

Formuliere ausdrücklich, was stabil bleiben muss. Zum Beispiel: „Das Produktetikett bleibt lesbar, die Kamera macht
einen langsamen Push-in, keine Szenenschnitte, natürlicher Raumton.“ Wenn mehrere Referenzen vorhanden sind, beschreibe,
welche visuelle oder Bewegungsqualität von welcher übernommen werden soll.
## Ausgabeoptionen {#output-options}

| Parameter | Typ | Standard | Werte |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` unterstützt `1080p` nicht |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` wählt ein Seitenverhältnis aus Eingabe und Prompt |
| `duration` | integer | `5` | 4 bis 15 Sekunden, oder `-1`, damit das Modell innerhalb des unterstützten Bereichs auswählt |
| `generate_audio` | boolean | `true` | Synchronisierte Stimme, Soundeffekte und Hintergrundmusik erzeugen |
| `seed` | integer | `-1` | `-1` bis `2^32-1`. Derselbe Prompt und Seed erzeugen ähnliche, aber nicht identische Ausgaben |
| `watermark` | boolean | `false` | Ein von KI erzeugtes Wasserzeichen in der unteren rechten Ecke hinzufügen |
| `tools` | array | `[]` | `[{"type": "web_search"}]` aktiviert die Websuche bei der Planung der Aufnahme |

### Aufgabensteuerung {#task-control}

| Parameter | Typ | Standard | Hinweise |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Zeitüberschreitung der Aufgabe in Sekunden, von 3600 bis 259200. Eine Aufgabe danach wird zu `expired` |
| `service_tier` | string | `default` | Diese Modelle unterstützen `flex` nicht |
| `safety_identifier` | string | — | Undurchsichtige Endnutzerkennung, höchstens 64 Zeichen. Sende einen Hash, keine rohen personenbezogenen Daten |

### Frame-Größe {#frame-size}

`resolution` und `ratio` bestimmen zusammen die Pixelabmessungen:

| Auflösung | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Aufgabenstatus {#task-status}

| `status` | Bedeutung | Was zu tun ist |
| --- | --- | --- |
| `queued` | Akzeptiert, wartet auf den Start | Alle 5 bis 10 Sekunden weiter pollen |
| `running` | Wird generiert | Weiter pollen |
| `succeeded` | Fertig | `content.video_url` herunterladen |
| `failed` | Von der Inhaltsprüfung abgelehnt oder das Modell ist auf einen Fehler gestoßen | `error.message` lesen. Den Prompt vor einem erneuten Versuch anpassen |
| `expired` | Hat `execution_expires_after` überschritten | Erneut senden |
| `cancelled` | Beendet, bevor die Generierung gestartet wurde | Erneut senden |

### Aufgabenfelder {#task-fields}

| Feld | Typ | Hinweise |
| --- | --- | --- |
| `id` | string | Die beim Senden zurückgegebene Aufgaben-ID |
| `model` | string | Der von dir gesendete Wert `model` |
| `status` | string | Siehe oben |
| `created_at` | integer | Unix-Sekunden |
| `updated_at` | integer | Unix-Sekunden. Entspricht `created_at`, bis die Aufgabe abgeschlossen ist |
| `content` | object | Leer, bis die Aufgabe erfolgreich ist. Enthält die generierte `video_url` |
| `usage` | object | Token-Zählungen. Siehe [Abrechnung](#billing) |
| `error` | object | Vorhanden für `failed` und `expired`. Enthält `code` und `message` |

### Vollständiger Python-Ablauf {#complete-python-flow}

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

## Abrechnung {#billing}

Diese Modelle berechnen auf Basis von `usage.completion_tokens`, die die Aufgabe meldet, wenn sie abgeschlossen ist. Die Token-Rate hängt von zwei
Dimensionen ab:

- **Ob die Eingabe Video enthält.** Video-zu-Video-Anfragen, also jedes `content`-Element vom Typ `video_url`, werden zu
  einem niedrigeren Satz abgerechnet als Text-zu-Video.
- **Ausgabeauflösung.** Bei `2.5-official` wird 1080p höher abgerechnet als 480p und 720p. Die Rate von `2.0-official` variiert nicht
  nach Auflösung.

`usage` meldet `completion_tokens` und `total_tokens`, die derzeit gleich sind. Während die Aufgabe läuft, ist es leer.
Siehe deinen [Kontoverlauf](/api-reference/account/history) für tatsächliche Gebühren und den
[Preisleitfaden](/guides/billing) für aktuelle Sätze.

## Fehler {#errors}

Eine ungültige Anfrage gibt sofort einen Fehler zurück. Ein Fehler zur Generierungszeit erscheint nach dem Polling in der Aufgabe. Beide verwenden ein
`error`-Objekt mit einem maschinenlesbaren `code` und einer menschenlesbaren `message`:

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

Häufige Schritte zur Fehlerbehebung:

| Ergebnis | Was zu versuchen ist |
| --- | --- |
| `400 InvalidParameter` | Prüfe den Modellnamen, den erforderlichen Inhalt, Rollen, Auflösung, Dauer und Asset-URLs |
| Aufgabenstatus `failed` mit einem Inhaltsprüfungsfehler | Schreibe den Prompt um oder ersetze das markierte Referenz-Asset, bevor du erneut sendest |
| Aufgabenstatus `expired` | Sende eine neue Aufgabe; erwäge ein längeres `execution_expires_after` für hochauflösende oder lange Clips |
| `429 RateLimitExceeded` | Deine Organisation hat ihr Video-Gleichzeitigkeitslimit oder ein Limit pro Minute erreicht; siehe [Gleichzeitigkeitslimits](/guides/concurrency-limits). Warte, bis eine laufende Aufgabe abgeschlossen ist, oder versuche es mit exponentiellem Backoff erneut |
| `503 ServiceUnavailable` | Wiederhole dieselbe Anfrage nach einer kurzen Verzögerung |
## Registrierte Media-Assets verwenden {#use-registered-media-assets}

SandBase stellt das offiziell kompatible Asset-Protokoll unter `/v1/assets` bereit. Die Asset-Anfrage und die zurückgegebene `asset://`
-Referenz folgen dem offiziellen Protokoll, und die Referenz wird in der nativen ByteDance Contents
Generations-Anfrage unverändert weitergereicht. Sowohl
`bytedance/seedance/2.5-official` als auch `bytedance/seedance/2.0-official` akzeptieren diese Referenz
dort, wo sie normalerweise eine öffentliche HTTP(S)-URL akzeptieren.

Der vollständige Ablauf ist:

1. Eine erreichbare Media-URL mit `POST /v1/assets` registrieren.
2. `GET /v1/assets/{external_id}` abfragen, bis der Provider meldet, dass das Asset verwendbar ist.
3. Die zurückgegebene `asset_url` in ein Seedance-`content`-Element einfügen und die Generierungsaufgabe absenden.

### Offiziell kompatible Asset-Operationen {#official-compatible-asset-operations}

| Methode | Pfad | Zweck |
| --- | --- | --- |
| `POST` | `/v1/assets` | Eine erreichbare Media-URL registrieren und eine offiziell kompatible `asset://`-Referenz erhalten |
| `GET` | `/v1/assets/{external_id}` | Den Provider-Status lesen und die aktuelle Vorschau-/Download-URL abrufen |

Die öffentliche API stellt derzeit Registrierung und Abfrage bereit. Asset-Gruppen, Auflistung, Umbenennung, Aktualisierung und Löschung sind
keine öffentlichen Operationen. Assets gehören zu der Organisation, die mit dem API-Schlüssel verknüpft ist.

### Schritt 1: das Asset registrieren {#step-1-register-the-asset}

Senden Sie die erreichbare URL an `POST /v1/assets`. `asset_type` ist case-sensitiv und muss `Image`, `Video` oder `Audio` sein:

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

Speichern Sie `asset_url` aus der Antwort:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Der Wert nach `asset://` ist die `external_id`, die von der offiziell kompatiblen Abfrageoperation verwendet wird.

### Schritt 2: Bereitschaft prüfen {#step-2-check-readiness}

Fragen Sie das Asset mit der `external_id` ab, ohne das Präfix `asset://`:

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

Behandeln Sie `status` als offenen Provider-Wert und nicht als vollständige Enum. Warten Sie, bis der Provider einen verwendbaren
Status meldet, bevor Sie die Generierungsaufgabe absenden; ein häufiger Bereitschaftswert ist `Active`. `download_url` wird vom Provider verwaltet und
kann während der Verarbeitung leer sein. Fragen Sie das Asset erneut ab, wenn Sie eine aktuelle Vorschau-URL benötigen. Verwenden Sie in Seedance-Anfragen weiterhin die persistente
`asset_url` und kopieren Sie nicht `download_url`.

### Schritt 3: mit dem Asset generieren {#step-3-generate-with-the-asset}

Platzieren Sie `asset_url` in dem URL-Feld, das dem Medientyp entspricht. Dieses Beispiel verwendet das registrierte Bild als visuelle
Referenz:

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

Die Erstellungsantwort gibt eine Task-`id` zurück. Polling
`GET /api/v3/contents/generations/tasks/{task_id}` wie auf der ausgewählten Modellseite beschrieben.

### Das Content-Element und die Rolle auswählen {#choose-the-content-item-and-role}

| Asset-Typ | `content[].type` | URL-Feld | Unterstützte Rolle | Verwendung |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Das Video mit diesem exakten Frame beginnen |
| Image | `image_url` | `image_url.url` | `last_frame` | Mit diesem Frame enden; `first_frame` in derselben Anfrage einschließen |
| Image | `image_url` | `image_url.url` | `reference_image` | Ein Motiv, Produkt, eine Komposition, ein Kostüm oder einen visuellen Stil beibehalten |
| Video | `video_url` | `video_url.url` | `reference_video` | Bewegung, Timing, Kameraführung oder Schnitt-Rhythmus übernehmen |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Stimme, Dialog, Musik oder Sounddesign übernehmen |

Audio kann nicht die einzige Eingabe sein. Kombinieren Sie ein `reference_audio`-Asset mit Text, einem Bild oder einem Video. Jede Anfrage, die
ein `video_url` enthält, verwendet den Abrechnungssatz für Video-zu-Video.

#### Video-Asset-Beispiel {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Audio-Asset-Beispiel {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### Direkte URL oder `asset://`-Referenz? {#direct-url-or-asset-reference}

| Eingabe | Am besten, wenn | Kompromiss |
| --- | --- | --- |
| Öffentliche HTTP(S)-URL | Das Medium bereits gehostet ist und einmal verwendet wird | Schnellster Weg, aber die URL muss während der Task-Übermittlung und des Provider-Abrufs erreichbar bleiben |
| `asset://`-Referenz | Das Medium über das offizielle Asset-Protokoll wiederverwendet wird | Fügt einen Registrierungs-/Bereitschaftsschritt hinzu und liefert dann eine persistente Referenz für spätere Seedance-Tasks |

Zu Anfrageparametern, Polling, Task-Status und Abrechnung siehe den [Seedance-Leitfaden](#seedance-guide) oben.

## Offizielle ByteDance-Ressourcen {#official-bytedance-resources}
- [Seedance-Video-Generierungsdokumentation](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [API zum Erstellen von Contents-Generations-Tasks](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Seedance 2.0 Prompting-Leitfaden](https://www.volcengine.com/docs/82379/2222480?lang=en)
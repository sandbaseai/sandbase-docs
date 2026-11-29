---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Generuj filmy Seedance 2.0 i 2.5 przez protokół zadań Volcengine Ark Contents Generations, w tym dane wejściowe, odpytywanie, rozliczanie i zasoby multimedialne.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Wyślij zadanie wideo Seedance. Pomyślne przesłanie zwraca HTTP 200 i identyfikator zadania SandBase.
  groups:
    - title: Treść żądania
      fields:
        - name: model
          type: string
          required: true
          description: "Obsługiwany identyfikator modelu: bytedance/seedance/2.0-official lub bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Tekst i opcjonalne dane wejściowe multimedialne. Kształty elementów są weryfikowane przez model.
        - name: duration
          type: integer
          required: false
          description: Przekazywane do modelu bez zmian. Obowiązuje walidacja modelu.
        - name: resolution
          type: string
          required: false
          description: Przekazywane do modelu bez zmian. Obowiązuje walidacja modelu.
        - name: ratio
          type: string
          required: false
          description: Przekazywane do modelu bez zmian. Obowiązuje walidacja modelu.
        - name: generate_audio
          type: boolean
          required: false
          description: Przekazywane do modelu bez zmian. Zażądaj wygenerowanego audio, gdy jest obsługiwane.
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

## Przewodnik po Seedance {#seedance-guide}

Seedance generuje wideo z tekstu, klatek początkowych i końcowych oraz referencji multimodalnych, takich jak obrazy, wideo i
audio. Używaj go do wszystkiego — od prostego klipu text-to-video po reżyserowany ujęcie, które podąża za wizualnym obiektem, ruchem
kamery i ścieżką dźwiękową.

Generowanie jest asynchroniczne. Wyślij zadanie, a następnie odpytywuj je, aż osiągnie stan terminalny.

## Wybór modelu {#choosing-a-model}

| `model` | Najlepsze do | Rozdzielczości wyjściowe |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | Dostarczanie w 1080p i najwyższa dostępna rozdzielczość wyjściowa | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | Tańsze generowanie, gdy wystarcza 480p lub 720p | 480p, 720p |

Oba modele akceptują ten sam multimodalny input i obsługują workflow text-to-video, image-to-video oraz multimodal reference
w jednym kształcie requestu. Wybierz `2.0-official`, gdy 480p lub 720p spełnia Twoje potrzeby i chcesz tańszej
opcji. Wybierz `2.5-official`, gdy potrzebujesz 1080p.

## Dokumentacja API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Wyświetlanie listy zadań oraz anulowanie lub usuwanie zadania nie są obsługiwane. Zapisz zwrócone `id` zadania, aby pobrać wynik.

Uwierzytelniaj każde żądanie tym samym kluczem API użytym do utworzenia zadania:

```
Authorization: Bearer $SANDBASE_API_KEY
```

Wartość `model` musi odpowiadać jednej z nazw w [Wybór modelu](#wybór-modelu). Odpytywanie jest obsługiwanym sposobem na
otrzymywanie wyników; nie polegaj na `callback_url` dla tego endpointu.

## Szybki start {#quickstart}

Wyślij zadanie:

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

Odpytywuj zadanie z tym `id` co 5 do 10 sekund, aż `status` będzie równy `succeeded`, `failed`, `expired` lub `cancelled`:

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

Wygenerowane wideo jest dostępne pod `content.video_url`.

## Wybierz workflow wejściowy {#choose-an-input-workflow}

API obsługuje siedem typowych workflow wejściowych. Każdy element w `content` ma `type`; kombinacja typów elementów i
ról wybiera workflow:

| Cel | Kombinacja `content` | Użyj, gdy |
| --- | --- | --- |
| Text to video | Text | Scenę można w całości opisać w promptcie |
| Animowanie klatki początkowej | Text (opcjonalnie) + image z `first_frame` | Pierwsza klatka musi odpowiadać dostarczonemu obrazowi |
| Przejście między dwiema klatkami | Text (opcjonalnie) + `first_frame` + `last_frame` | Ujęcie wymaga kontrolowanego początku i końca |
| Podążanie za referencją wizualną | Text (opcjonalnie) + image z `reference_image` | Obiekt, produkt, kostium lub styl wizualny powinny pozostać rozpoznawalne |
| Podążanie za ruchem lub językiem kamery | Text (opcjonalnie) + video z `reference_video` | Ruch, timing, rytm montażu lub ruch kamery pochodzą z klipu referencyjnego |
| Dodanie referencji audio | Text/image/video + audio z `reference_audio` | Dialog, muzyka, głos lub sound design powinny kierować wynikiem |
| Pełna multimodalna reżyseria | Text + image + video + audio references | Różne zasoby kontrolują wygląd, ruch i dźwięk w jednym ujęciu |

Audio nie może występować samodzielnie. Każdy request zawierający element audio musi też zawierać co najmniej jeden element
text, image lub video.

### Kształty elementów content {#content-item-shapes}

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

`role` określa, jak model ma użyć zasobu:

| Zasób | `role` | Efekt |
| --- | --- | --- |
| Image | `first_frame` | Użyj obrazu jako klatki początkowej |
| Image | `last_frame` | Użyj obrazu jako klatki końcowej; dołącz `first_frame` w tym samym requestcie |
| Image | `reference_image` | Odwołaj się do obiektu, kompozycji, produktu, kostiumu lub stylu wizualnego |
| Video | `reference_video` | Odwołaj się do ruchu, pracy kamery, timingu lub rytmu montażu |
| Audio | `reference_audio` | Odwołaj się do głosu, dialogu, muzyki lub sound designu |

Elementy Image akceptują albo publiczny URL, albo wbudowaną wartość `data:image/...;base64,...`. Referencje Video i audio powinny
używać publicznych URL-i, które model może pobrać.

Dołączenie dowolnego elementu `video_url` przełącza request w tryb video-to-video, co zmienia tempo tokenów. Zobacz
[Billing](#billing).

## Typowe przepisy {#common-recipes}

Poniższe przykłady pokazują treści requestów. Wyślij dowolny z nich do endpointu tworzenia zadania pokazanym w [Szybki start](#szybki-start).

### Animowanie pierwszej klatki {#animate-a-first-frame}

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

### Utworzenie przejścia od pierwszej do ostatniej klatki {#create-a-first-to-last-frame-transition}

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

### Reżyserowanie ujęcia z referencjami obrazu, wideo i audio {#direct-a-shot-with-image-video-and-audio-references}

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

Użyj promptu, aby przypisać każdej referencji jasne zadanie: na przykład „zachowaj wygląd produktu z obrazu, użyj
ruchu kamery z wideo i podążaj za tempem audio”. To jest bardziej niezawodne niż proszenie każdego zasobu
o kontrolowanie całego wyniku.

## Pisanie skutecznego promptu {#writing-an-effective-prompt}

Praktyczny prompt zwykle ma następującą kolejność:

1. **Subject** — kto lub co pojawia się w ujęciu.
2. **Action** — co się zmienia lub porusza.
3. **Scene** — lokalizacja, pora dnia, pogoda i otaczające szczegóły.
4. **Visual style** — cinematic, documentary, product commercial, animation i tak dalej.
5. **Camera** — kadrowanie, charakter obiektywu, ruch kamery i cięcia.
6. **Sound** — dialog, ambience, muzyka lub efekty, gdy `generate_audio` jest włączone.

Bądź precyzyjny co do tego, co musi pozostać stabilne. Na przykład: „Etykieta produktu pozostaje czytelna, kamera wykonuje jedno powolne
zbliżenie, bez cięć scen, naturalny dźwięk pomieszczenia.” Gdy obecnych jest kilka referencji, opisz, jaką jakość wizualną lub ruchową
należy zaczerpnąć z każdej z nich.
## Opcje wyjściowe {#output-options}

| Parametr | Typ | Domyślnie | Wartości |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` nie obsługuje `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` wybiera proporcje na podstawie wejścia i promptu |
| `duration` | integer | `5` | 4 do 15 sekund, lub `-1`, aby model wybrał w obsługiwanym zakresie |
| `generate_audio` | boolean | `true` | Generuj zsynchronizowany głos, efekty dźwiękowe i muzykę w tle |
| `seed` | integer | `-1` | `-1` do `2^32-1`. Ten sam prompt i seed dają podobny, ale nieidentyczny wynik |
| `watermark` | boolean | `false` | Dodaj znak wodny wygenerowany przez AI w prawym dolnym rogu |
| `tools` | array | `[]` | `[{"type": "web_search"}]` włącza wyszukiwanie w sieci podczas planowania ujęcia |

### Kontrola zadania {#task-control}

| Parametr | Typ | Domyślnie | Uwagi |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Limit czasu zadania w sekundach, od 3600 do 259200. Zadanie po tym czasie staje się `expired` |
| `service_tier` | string | `default` | Te modele nie obsługują `flex` |
| `safety_identifier` | string | — | Opaque identyfikator użytkownika końcowego, maksymalnie 64 znaki. Wyślij hash, a nie surowe dane osobowe |

### Rozmiar klatki {#frame-size}

`resolution` i `ratio` razem określają wymiary w pikselach:

| Rozdzielczość | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Status zadania {#task-status}

| `status` | Znaczenie | Co zrobić |
| --- | --- | --- |
| `queued` | Przyjęte, czeka na rozpoczęcie | Sprawdzaj status co 5 do 10 sekund |
| `running` | Generowanie | Sprawdzaj status |
| `succeeded` | Gotowe | Pobierz `content.video_url` |
| `failed` | Odrzucone przez moderację treści albo model napotkał błąd | Odczytaj `error.message`. Dostosuj prompt przed ponowną próbą |
| `expired` | Przekroczono `execution_expires_after` | Wyślij ponownie |
| `cancelled` | Zakończone przed rozpoczęciem generowania | Wyślij ponownie |

### Pola zadania {#task-fields}

| Pole | Typ | Uwagi |
| --- | --- | --- |
| `id` | string | Identyfikator zadania zwrócony przy wysłaniu |
| `model` | string | Wartość `model`, którą wysłałeś |
| `status` | string | Patrz wyżej |
| `created_at` | integer | Sekundy Unix |
| `updated_at` | integer | Sekundy Unix. Równe `created_at` do momentu zakończenia zadania |
| `content` | object | Puste, dopóki zadanie nie zakończy się powodzeniem. Zawiera wygenerowany `video_url` |
| `usage` | object | Liczba tokenów. Zobacz [Rozliczenia](#billing) |
| `error` | object | Obecne dla `failed` i `expired`. Zawiera `code` i `message` |

### Pełny przepływ w Pythonie {#complete-python-flow}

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

## Rozliczenia {#billing}

Te modele są rozliczane na podstawie `usage.completion_tokens`, które zadanie raportuje po zakończeniu. Stawka tokenów zależy od dwóch
wymiarów:

- **Czy wejście zawiera wideo.** Żądania video-to-video, czyli dowolny element `content` typu `video_url`, są rozliczane
  według niższej stawki niż text-to-video.
- **Rozdzielczość wyjściowa.** Dla `2.5-official` 1080p jest rozliczane wyżej niż 480p i 720p. Stawka `2.0-official` nie różni się
  w zależności od rozdzielczości.

`usage` raportuje `completion_tokens` i `total_tokens`, które obecnie są równe. Jest puste, gdy zadanie jest w trakcie działania.
Zobacz swoją [historię konta](/api-reference/account/history), aby sprawdzić rzeczywiste opłaty, oraz
[przewodnik po cenach](/guides/billing), aby poznać aktualne stawki.

## Błędy {#errors}

Nieprawidłowe żądanie zwraca błąd natychmiast. Błąd w czasie generowania pojawia się w zadaniu po sprawdzeniu statusu. Oba używają
obiektu `error` z czytelnym dla maszyny `code` i czytelnym dla człowieka `message`:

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

Typowe kroki naprawcze:

| Wynik | Co spróbować |
| --- | --- |
| `400 InvalidParameter` | Sprawdź nazwę modelu, wymagane treści, role, resolution, duration i adresy URL zasobów |
| Status zadania `failed` z błędem moderacji treści | Przepisz prompt lub zastąp oznaczony zasób referencyjny przed ponownym wysłaniem |
| Status zadania `expired` | Wyślij nowe zadanie; rozważ dłuższe `execution_expires_after` dla materiałów w wysokiej rozdzielczości lub długich klipów |
| `429 RateLimitExceeded` | Twoja organizacja osiągnęła limit równoczesnych zadań wideo albo limit na minutę; zobacz [Limity współbieżności](/guides/concurrency-limits). Poczekaj, aż bieżące zadanie się zakończy, albo spróbuj ponownie z wykładniczym opóźnieniem |
| `503 ServiceUnavailable` | Spróbuj ponownie tego samego żądania po krótkim opóźnieniu |
## Używaj zarejestrowanych Assetów multimedialnych {#use-registered-media-assets}

SandBase udostępnia zgodny z oficjalnym protokół Asset pod adresem `/v1/assets`. Żądanie Asset i zwracane odwołanie `asset://`
są zgodne z oficjalnym protokołem, a odwołanie jest przekazywane bez zmian w natywnym żądaniu ByteDance Contents
Generations. Zarówno
`bytedance/seedance/2.5-official`, jak i `bytedance/seedance/2.0-official` akceptują to odwołanie
tam, gdzie normalnie akceptują publiczny adres URL HTTP(S).

Pełny przepływ pracy wygląda następująco:

1. Zarejestruj dostępny adres URL multimediów za pomocą `POST /v1/assets`.
2. Wykonuj zapytania `GET /v1/assets/{external_id}` aż dostawca zgłosi, że Asset jest użyteczny.
3. Umieść zwrócony `asset_url` w elemencie `content` Seedance i prześlij zadanie generowania.

### Operacje Asset zgodne z oficjalnym protokołem {#official-compatible-asset-operations}

| Metoda | Ścieżka | Cel |
| --- | --- | --- |
| `POST` | `/v1/assets` | Zarejestruj dostępny adres URL multimediów i otrzymaj zgodne z oficjalnym protokołem odwołanie `asset://` |
| `GET` | `/v1/assets/{external_id}` | Odczytaj status dostawcy i uzyskaj bieżący adres URL podglądu/pobierania |

Publiczne API obecnie udostępnia rejestrację i wyszukiwanie. Grupy Assetów, listowanie, zmiana nazwy, aktualizacja i usuwanie nie są publicznymi operacjami. Assety należą do organizacji powiązanej z kluczem API.

### Krok 1: zarejestruj Asset {#step-1-register-the-asset}

Wyślij dostępny adres URL do `POST /v1/assets`. `asset_type` rozróżnia wielkość liter i musi mieć wartość `Image`, `Video` lub `Audio`:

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

Zapisz `asset_url` z odpowiedzi:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Wartość po `asset://` to `external_id` używany przez zgodną z oficjalnym protokołem operację wyszukiwania.

### Krok 2: sprawdź gotowość {#step-2-check-readiness}

Wykonaj zapytanie o Asset z `external_id`, bez prefiksu `asset://`:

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

Traktuj `status` jako otwartą wartość dostawcy, a nie wyczerpujące wyliczenie. Poczekaj, aż dostawca zgłosi stan użyteczny, zanim prześlesz zadanie generowania; częstą gotową wartością jest `Active`. `download_url` jest zarządzany przez dostawcę i
może być pusty podczas przetwarzania. Wykonaj ponownie zapytanie o Asset, gdy potrzebujesz bieżącego adresu URL podglądu. Nadal używaj trwałego
`asset_url` w żądaniach Seedance zamiast kopiować `download_url`.

### Krok 3: generuj z Assetem {#step-3-generate-with-the-asset}

Umieść `asset_url` w polu URL, które odpowiada typowi multimediów. Ten przykład używa zarejestrowanego obrazu jako odniesienia wizualnego:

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

Odpowiedź create zwraca `id` zadania. Sprawdzaj okresowo
`GET /api/v3/contents/generations/tasks/{task_id}` zgodnie z opisem na wybranej stronie modelu.

### Wybierz element content i rolę {#choose-the-content-item-and-role}

| Typ Assetu | `content[].type` | Pole URL | Obsługiwana rola | Zastosowanie |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Rozpocznij wideo od tej dokładnej klatki |
| Image | `image_url` | `image_url.url` | `last_frame` | Zakończ na tej klatce; dołącz `first_frame` w tym samym żądaniu |
| Image | `image_url` | `image_url.url` | `reference_image` | Zachowaj postać, produkt, kompozycję, kostium lub styl wizualny |
| Video | `video_url` | `video_url.url` | `reference_video` | Odwzoruj ruch, timing, pracę kamery lub rytm montażu |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Odwzoruj głos, dialog, muzykę lub projekt dźwięku |

Audio nie może być jedynym wejściem. Połącz Asset `reference_audio` z tekstem, obrazem lub wideo. Każde żądanie, które
zawiera `video_url`, korzysta ze stawki rozliczeniowej video-to-video.

#### Przykład Assetu wideo {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Przykład Assetu audio {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### Bezpośredni adres URL czy odwołanie `asset://`? {#direct-url-or-asset-reference}

| Wejście | Najlepsze, gdy | Kompromis |
| --- | --- | --- |
| Publiczny adres URL HTTP(S) | Multimedia są już hostowane i używane jednorazowo | Najszybsza ścieżka, ale adres URL musi pozostać dostępny podczas przesyłania zadania i pobierania przez dostawcę |
| Odwołanie `asset://` | Multimedia są ponownie używane przez oficjalny protokół Asset | Dodaje krok rejestracji/gotowości, a następnie daje trwałe odwołanie do późniejszych zadań Seedance |

Informacje o parametrach żądania, polling, statusach zadań i rozliczeniach znajdziesz w [przewodniku po Seedance](#seedance-guide) powyżej.

## Oficjalne zasoby ByteDance {#official-bytedance-resources}
- [Dokumentacja generowania wideo Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [API tworzenia zadania generowania contents](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Przewodnik promptowania Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)
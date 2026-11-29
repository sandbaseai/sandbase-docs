---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Volcengine Ark Contents Generations görev protokolü üzerinden Seedance 2.0 ve 2.5 videoları oluşturun; girişler, yoklama, faturalandırma ve medya Assets dahil.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Bir Seedance video görevi gönderin. Başarılı bir gönderim HTTP 200 ve bir SandBase görev kimliği döndürür.
  groups:
    - title: İstek gövdesi
      fields:
        - name: model
          type: string
          required: true
          description: "Desteklenen model tanımlayıcısı: bytedance/seedance/2.0-official veya bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Yazılı metin ve isteğe bağlı medya girişleri. Öğe yapıları model tarafından doğrulanır.
        - name: duration
          type: integer
          required: false
          description: Modele değiştirilmeden iletilir. Model doğrulaması uygulanır.
        - name: resolution
          type: string
          required: false
          description: Modele değiştirilmeden iletilir. Model doğrulaması uygulanır.
        - name: ratio
          type: string
          required: false
          description: Modele değiştirilmeden iletilir. Model doğrulaması uygulanır.
        - name: generate_audio
          type: boolean
          required: false
          description: Modele değiştirilmeden iletilir. Desteklendiğinde oluşturulan sesi isteyin.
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

## Seedance kılavuzu {#seedance-guide}

Seedance, metinden, başlangıç ve bitiş karelerinden ve görüntü, video ve ses gibi çok modlu referanslardan video üretir. Bunu, basit bir metinden videoya klipten görsel bir özneyi, kamera hareketini ve film müziğini takip eden yönetilmiş bir çekime kadar her şey için kullanın.

Üretim eşzamansızdır. Bir görev gönderin, ardından terminal bir duruma ulaşana kadar onu yoklayın.

## Bir model seçme {#choosing-a-model}

| `model` | En uygun kullanım | Çıkış çözünürlükleri |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | 1080p teslimat ve mevcut en yüksek çıkış çözünürlüğü | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | 480p veya 720p yeterliyse daha düşük maliyetli üretim | 480p, 720p |

Her iki model de aynı çok modlu girdiyi kabul eder ve tek bir istek yapısında metinden videoya, görüntüden videoya ve çok modlu referans iş akışlarını destekler. 480p veya 720p ihtiyaçlarınızı karşılıyor ve daha düşük fiyatlı seçeneği istiyorsanız `2.0-official` seçin. 1080p gerektiğinde `2.5-official` seçin.

## API referansı {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Görevleri listeleme ve bir görevi iptal etme veya silme desteklenmez. Sonucu almak için döndürülen görev `id` değerini saklayın.

Her isteği, görevi oluşturmak için kullanılan aynı API anahtarıyla kimlik doğrulayın:

```
Authorization: Bearer $SANDBASE_API_KEY
```

`model` değeri, [Bir model seçme](#bir-model-seçme) bölümündeki adlardan biriyle eşleşmelidir. Sonuç almak için desteklenen yöntem yoklamadır; bu uç nokta için `callback_url`'ye güvenmeyin.

## Hızlı başlangıç {#quickstart}

Bir görev gönderin:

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

`status` `succeeded`, `failed`, `expired` veya `cancelled` olana kadar görevi her 5 ila 10 saniyede bir, bu `id` ile yoklayın:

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

Oluşturulan video `content.video_url` adresinde kullanılabilir.

## Bir girdi iş akışı seçin {#choose-an-input-workflow}

API yedi yaygın girdi iş akışını destekler. `content` içindeki her öğenin bir `type` değeri vardır; öğe türleri ve rollerin birleşimi iş akışını seçer:

| Hedef | `content` birleşimi | Ne zaman kullanılır |
| --- | --- | --- |
| Metinden videoya | Text | Sahne tamamen prompt ile tanımlanabiliyorsa |
| Bir başlangıç karesini canlandırma | Text (isteğe bağlı) + `first_frame` ile image | İlk kare, sağlanan bir görüntüyle eşleşmelidir |
| İki kare arasında geçiş | Text (isteğe bağlı) + `first_frame` + `last_frame` | Çekimin kontrollü bir başlangıca ve bitişe ihtiyacı varsa |
| Görsel bir referansı takip etme | Text (isteğe bağlı) + `reference_image` ile image | Bir özne, ürün, kostüm veya görsel stil tanınabilir kalmalıdır |
| Hareketi veya kamera dilini takip etme | Text (isteğe bağlı) + `reference_video` ile video | Hareket, zamanlama, kurgu ritmi veya kamera hareketi bir referans klipten gelir |
| Bir ses referansı ekleme | Text/image/video + `reference_audio` ile audio | Diyalog, müzik, ses veya ses tasarımı sonucu yönlendirmelidir |
| Tam çok modlu yönlendirme | Text + image + video + audio referansları | Farklı varlıklar görünümü, hareketi ve sesi tek bir çekimde kontrol eder |

Audio tek başına kullanılamaz. Audio öğesi içeren her istek, en az bir text, image veya video öğesi de içermelidir.

### Content öğesi biçimleri {#content-item-shapes}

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

`role`, modelin varlığı nasıl kullanması gerektiğini belirtir:

| Varlık | `role` | Etki |
| --- | --- | --- |
| Image | `first_frame` | Görüntüyü açılış karesi olarak kullan |
| Image | `last_frame` | Görüntüyü kapanış karesi olarak kullan; aynı isteğe bir `first_frame` ekleyin |
| Image | `reference_image` | Özneyi, kompozisyonu, ürünü, kostümü veya görsel stili referans al |
| Video | `reference_video` | Hareketi, kamera çalışmasını, zamanlamayı veya kurgu ritmini referans al |
| Audio | `reference_audio` | Sesi, diyaloğu, müziği veya ses tasarımını referans al |

Image öğeleri, herkese açık bir URL ya da satır içi `data:image/...;base64,...` değeri kabul eder. Video ve audio referansları, modelin indirebileceği herkese açık URL'ler kullanmalıdır.

Herhangi bir `video_url` öğesinin eklenmesi, isteği video-to-video moduna alır ve bu da token oranını değiştirir. [Faturalandırma](#faturalandırma) bölümüne bakın.

## Yaygın tarifler {#common-recipes}

Aşağıdaki örnekler istek gövdelerini gösterir. Bunlardan herhangi birini [Hızlı başlangıç](#hızlı-başlangıç) bölümünde gösterilen create-task uç noktasına gönderin.

### Bir ilk kareyi canlandırma {#animate-a-first-frame}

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

### İlk kareden son kareye geçiş oluşturma {#create-a-first-to-last-frame-transition}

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

### Görüntü, video ve ses referanslarıyla bir çekimi yönlendirme {#direct-a-shot-with-image-video-and-audio-references}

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

Prompt'u, her referansa net bir görev vermek için kullanın: örneğin, “ürün görünümünü görüntüden koru, kamera hareketini videodan kullan ve sesin temposunu takip et.” Bu, her varlığın tüm sonucu kontrol etmesini istemekten daha güvenilirdir.

## Etkili bir prompt yazma {#writing-an-effective-prompt}

Pratik bir prompt genellikle şu sırayı izler:

1. **Özne** — çekimde kim veya ne görünüyor.
2. **Eylem** — ne değişiyor veya hareket ediyor.
3. **Sahne** — konum, günün saati, hava durumu ve çevresel ayrıntılar.
4. **Görsel stil** — sinematik, belgesel, ürün reklamı, animasyon vb.
5. **Kamera** — kadraj, lens hissi, kamera hareketi ve kesmeler.
6. **Ses** — `generate_audio` etkinleştirildiğinde diyalog, ambiyans, müzik veya efektler.

Sabit kalması gerekenleri açıkça belirtin. Örneğin: “Ürün etiketi okunabilir kalır, kamera tek bir yavaş yakınlaşma yapar, sahne kesmesi yok, doğal oda sesi.” Birden fazla referans bulunduğunda, her birinden hangi görsel veya hareket kalitesinin alınacağını açıklayın.
## Çıktı seçenekleri {#output-options}

| Parametre | Tür | Varsayılan | Değerler |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` `1080p` desteklemez |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive`, girdiden ve istemden bir oran seçer |
| `duration` | integer | `5` | 4 ila 15 saniye, ya da desteklenen aralık içinde modeli seçmesi için `-1` |
| `generate_audio` | boolean | `true` | Senkronize ses, ses efektleri ve arka plan müziği oluşturur |
| `seed` | integer | `-1` | `-1` ile `2^32-1` arası. Aynı istem ve seed benzer, ancak aynı olmayan çıktı üretir |
| `watermark` | boolean | `false` | Sağ alt köşeye yapay zeka tarafından oluşturulmuş bir filigran ekler |
| `tools` | array | `[]` | `[{"type": "web_search"}]` çekimi planlarken web aramasını etkinleştirir |

### Görev kontrolü {#task-control}

| Parametre | Tür | Varsayılan | Notlar |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Görev zaman aşımı saniye cinsindendir, 3600 ile 259200 arasındadır. Bunu aşan bir görev `expired` olur |
| `service_tier` | string | `default` | Bu modeller `flex` desteklemez |
| `safety_identifier` | string | — | Opak son kullanıcı tanımlayıcısı, en fazla 64 karakter. Ham kişisel veri değil, bir hash gönderin |

### Kare boyutu {#frame-size}

`resolution` ve `ratio` birlikte piksel boyutlarını belirler:

| Çözünürlük | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Görev durumu {#task-status}

| `status` | Anlamı | Ne yapılmalı |
| --- | --- | --- |
| `queued` | Kabul edildi, başlaması bekleniyor | Her 5 ila 10 saniyede bir sorgulamaya devam edin |
| `running` | Oluşturuluyor | Sorgulamaya devam edin |
| `succeeded` | Tamamlandı | `content.video_url` adresini indirin |
| `failed` | İçerik incelemesi tarafından reddedildi veya model hata verdi | Yeniden denemeden önce `error.message` öğesini okuyun. İstemi ayarlayın |
| `expired` | `execution_expires_after` süresi aşıldı | Tekrar gönderin |
| `cancelled` | Oluşturma başlamadan önce sonlandı | Tekrar gönderin |

### Görev alanları {#task-fields}

| Alan | Tür | Notlar |
| --- | --- | --- |
| `id` | string | Gönderimde döndürülen görev kimliği |
| `model` | string | Gönderdiğiniz `model` değeri |
| `status` | string | Yukarıya bakın |
| `created_at` | integer | Unix saniyesi |
| `updated_at` | integer | Unix saniyesi. Görev tamamlanana kadar `created_at` ile aynıdır |
| `content` | object | Görev başarılı olana kadar boş. Oluşturulan `video_url` değerini taşır |
| `usage` | object | Token sayıları. [Faturalandırma](#billing) bölümüne bakın |
| `error` | object | `failed` ve `expired` için bulunur. `code` ve `message` içerir |

### Tam Python akışı {#complete-python-flow}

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

## Faturalandırma {#billing}

Bu modeller, görev tamamlandığında raporlanan `usage.completion_tokens` üzerinden ücretlendirilir. Token oranı iki
boyuta bağlıdır:

- **Girdinin video içerip içermemesi.** `video_url` türünde herhangi bir `content` öğesi içeren video-to-video istekleri,
  text-to-video'ya göre daha düşük bir oranda ücretlendirilir.
- **Çıkış çözünürlüğü.** `2.5-official` için 1080p, 480p ve 720p'ye göre daha yüksek ücretlendirilir. `2.0-official` oranı
  çözünürlüğe göre değişmez.

`usage`, şu anda eşit olan `completion_tokens` ve `total_tokens` değerlerini raporlar. Görev çalışırken boştur.
Gerçek ücretler için [hesap geçmişinize](/api-reference/account/history) bakın ve güncel oranlar için
[fiyatlandırma kılavuzuna](/guides/billing) bakın.

## Hatalar {#errors}

Geçersiz bir istek hemen bir hata döndürür. Oluşturma sırasında oluşan bir hata, sorgulama sonrasında görevde görünür. Her ikisi de makine tarafından okunabilir bir `code` ve insanlar tarafından okunabilir bir `message` içeren bir `error` nesnesi kullanır:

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

Yaygın kurtarma adımları:

| Sonuç | Denenecek şey |
| --- | --- |
| `400 InvalidParameter` | Model adını, gerekli içeriği, rolleri, çözünürlüğü, süreyi ve varlık URL'lerini kontrol edin |
| `failed` görev durumu ve içerik incelemesi hatası | Tekrar göndermeden önce istemi yeniden yazın veya işaretlenen referans varlığı değiştirin |
| `expired` görev durumu | Yeni bir görev gönderin; yüksek çözünürlük veya uzun klipler için daha uzun bir `execution_expires_after` düşünün |
| `429 RateLimitExceeded` | Kuruluşunuz video eşzamanlılık sınırına veya dakika başına bir sınıra ulaştı; [Eşzamanlılık sınırları](/guides/concurrency-limits) bölümüne bakın. Çalışan bir görevin bitmesini bekleyin veya üstel geri çekilme ile yeniden deneyin |
| `503 ServiceUnavailable` | Kısa bir gecikmeden sonra aynı isteği yeniden deneyin |
## Kayıtlı medya Asset’lerini kullanın {#use-registered-media-assets}

SandBase, resmi uyumlu Asset protokolünü `/v1/assets` altında sunar. Asset isteği ve döndürülen `asset://`
referansı resmi protokolü takip eder ve referans, yerel ByteDance Contents
Generations isteğinde değişmeden iletilir. Hem
`bytedance/seedance/2.5-official` hem de `bytedance/seedance/2.0-official`, bu referansı
normalde genel bir HTTP(S) URL’sini kabul ettikleri yerde kabul eder.

Tam iş akışı şöyledir:

1. Ulaşılabilir bir medya URL’sini `POST /v1/assets` ile kaydedin.
2. Sağlayıcı Asset’in kullanılabilir olduğunu bildirene kadar `GET /v1/assets/{external_id}` ile sorgulayın.
3. Dönen `asset_url` değerini bir Seedance `content` öğesine koyun ve üretim görevini gönderin.

### Resmi uyumlu Asset işlemleri {#official-compatible-asset-operations}

| Method | Path | Amaç |
| --- | --- | --- |
| `POST` | `/v1/assets` | Ulaşılabilir bir medya URL’sini kaydedin ve resmi uyumlu bir `asset://` referansı alın |
| `GET` | `/v1/assets/{external_id}` | Sağlayıcı durumunu okuyun ve geçerli önizleme/indirme URL’sini alın |

Genel API şu anda kayıt ve sorgulamayı sunar. Asset grupları, listeleme, yeniden adlandırma, güncelleme ve silme
genel işlemler değildir. Asset’ler, API anahtarıyla ilişkili kuruluşa aittir.

### Adım 1: Asset’i kaydedin {#step-1-register-the-asset}

Ulaşılabilir URL’yi `POST /v1/assets` adresine gönderin. `asset_type` büyük/küçük harfe duyarlıdır ve `Image`, `Video` veya `Audio` olmalıdır:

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

Yanıttan `asset_url` değerini kaydedin:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

`asset://` sonrasındaki değer, resmi uyumlu sorgulama işleminde kullanılan `external_id`’dir.

### Adım 2: hazır olup olmadığını kontrol edin {#step-2-check-readiness}

Asset’i, `asset://` öneki olmadan `external_id` ile sorgulayın:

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

`status` değerini, kapsamlı bir enum yerine açık bir sağlayıcı değeri olarak değerlendirin. Üretim görevini göndermeden önce
sağlayıcı kullanılabilir bir durum bildirene kadar bekleyin; yaygın bir hazır değeri `Active`’dir. `download_url`, sağlayıcı tarafından yönetilir ve
işlenirken boş olabilir. Geçerli bir önizleme URL’sine ihtiyaç duyduğunuzda Asset’i yeniden sorgulayın. Seedance isteklerinde
`download_url` değerini kopyalamak yerine kalıcı `asset_url` değerini kullanmaya devam edin.

### Adım 3: Asset ile üretin {#step-3-generate-with-the-asset}

`asset_url` değerini, medya türüyle eşleşen URL alanına yerleştirin. Bu örnek, kayıtlı görüntüyü görsel
referans olarak kullanır:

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

Oluşturma yanıtı bir görev `id` değeri döndürür. Seçilen model sayfasında açıklandığı gibi
`GET /api/v3/contents/generations/tasks/{task_id}` ile sorgulayın.

### İçerik öğesini ve rolü seçin {#choose-the-content-item-and-role}

| Asset türü | `content[].type` | URL alanı | Desteklenen rol | Bunun için kullanın |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Videoyu tam olarak bu kareden başlatın |
| Image | `image_url` | `image_url.url` | `last_frame` | Bu karede bitirin; aynı isteğe bir `first_frame` ekleyin |
| Image | `image_url` | `image_url.url` | `reference_image` | Bir özneyi, ürünü, kompozisyonu, kostümü veya görsel stili koruyun |
| Video | `video_url` | `video_url.url` | `reference_video` | Hareketi, zamanlamayı, kamera çalışmasını veya kurgu ritmini takip edin |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Sesi, diyaloğu, müziği veya ses tasarımını takip edin |

Audio tek başına giriş olamaz. Bir `reference_audio` Asset’ini metin, bir görüntü veya bir video ile birleştirin. `video_url`
içeren herhangi bir istek, video-to-video ücretlendirme oranını kullanır.

#### Video Asset örneği {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Audio Asset örneği {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### Doğrudan URL mi yoksa `asset://` referansı mı? {#direct-url-or-asset-reference}

| Girdi | En iyi olduğu durum | Dezavantaj |
| --- | --- | --- |
| Public HTTP(S) URL | Medya zaten barındırılıyorsa ve bir kez kullanılacaksa | En hızlı yoldur, ancak URL’nin görev gönderimi ve sağlayıcı çekimi boyunca erişilebilir kalması gerekir |
| `asset://` referansı | Medya resmi Asset protokolü üzerinden yeniden kullanılıyorsa | Bir kayıt/hazır olma adımı ekler, ardından sonraki Seedance görevleri için kalıcı bir referans sağlar |

İstek parametreleri, yoklama, görev durumları ve ücretlendirme için yukarıdaki [Seedance kılavuzu](#seedance-guide) bölümüne bakın.

## Resmi ByteDance kaynakları {#official-bytedance-resources}
- [Seedance video üretim dokümantasyonu](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [İçerik üretim görevi oluşturma API’si](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Seedance 2.0 istem oluşturma kılavuzu](https://www.volcengine.com/docs/82379/2222480?lang=en)
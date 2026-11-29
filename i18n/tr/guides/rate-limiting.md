---
i18nSource: db83eea22d1dbfa8
title: Hız sınırları
description: SandBase API hız sınırlarını sınırlı yeniden denemeler, jitter, kuyruklar ve idempotency farkında istek işleme ile güvenli şekilde yönetin.
---

# Hız sınırları {#rate-limits}

Kuruluşunuzun, [hesap seviyesine](/guides/concurrency-limits#default-limits) göre ayarlanmış istek-dakika sınırları vardır.
Bunlar, kuruluş içindeki her API anahtarı tarafından paylaşılır ve bir dakikalık kayan pencere üzerinden sayılır. Yukarı akış model
sağlayıcıları da kendi `429 Too Many Requests` yanıtlarını döndürebilir.

## Hesap seviyesine göre varsayılan sınırlar {#default-limits-by-account-level}

Seviyeniz, [Concurrency limits](/guides/concurrency-limits#default-limits) bölümünde açıklandığı gibi, yaptığınız en büyük tek ücretli yüklemeye göre belirlenir.

| Seviye | Tek yükleme | LLM istekleri / dk | Görüntü istekleri / dk | Ücretsiz modeller / dk |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Varsayılan | 120 | 20 | 30 |
| Silver | $10 veya daha fazla | 600 | 60 | 60 |
| Gold | $100 veya daha fazla | 2,000 | 300 | 200 |
| Platinum | $500 veya daha fazla | 5,000 | 1,000 | 500 |
| Diamond | Satış ekibiyle iletişime geçin | Özel | Özel | Özel |

- **LLM istekleri** `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages` ve Gemini `generateContent` ile `streamGenerateContent` uç noktalarını sayar; buna Gemini `generateContent` üzerinden çağrılan görüntü modelleri de dahildir.
- **Görüntü istekleri** `POST /v1/run`, `POST /v1/chat/completions` ve OpenAI Images uç noktaları (`/v1/images/generations`, `/v1/images/edits`) üzerinden gönderilen görüntü modellerini sayar. Chat Completions üzerinden çağrılan bir görüntü modeli hem LLM hem de görüntü sınırına dahil edilir. Gemini `generateContent` üzerinden çağrılan görüntü modelleri yalnızca LLM sınırına dahil edilir.
- **Ücretsiz modeller**, kimliği `:free` ile biten modellerdir; örneğin `deepseek/deepseek-v4.1-flash:free`. Bunlar LLM sınırından ayrı olarak sayılır ve her ikisi de uygulanır. Aynı kimliğe sahip, ancak `:free` olmadan kullanılan ücretli modelin ücretsiz model sınırı yoktur.
- **Diamond** sınırları, SandBase satış ekibiyle iş yükünüz için belirlenir. Platinum sınırlarından daha fazlası için [satış ekibiyle iletişime geçin](https://www.sandbase.ai/contact-sales).
- SandBase tarafından kuruluşunuz için belirlenen bir sınır, varsayılan LLM sınırının yerine geçer; daha yüksek veya daha düşük olabilir. Bu sınır ayrıca `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions` ile Volcengine ve Tripo uyumlu görev uç noktalarına da uygulanır; bunların varsayılan LLM sınırı yoktur. Kuruluş içindeki her API anahtarı aynı sınırlara dahil edilir, bu yüzden daha fazla anahtar oluşturmak sınırları artırmaz.
- İş yükünüz daha yüksek bir sınır gerektiriyorsa, kuruluşu, uygulamayı, beklenen sabit hızı ve beklenen ani yük hızını belirterek SandBase desteğiyle iletişime geçin.
- `GET /v1/run/{id}` gibi yoklama uç noktaları sayılmaz.

## 429 yanıtını işleme {#handle-a-429-response}

Platform tarafından oluşturulan `/v1/*` hız sınırı yanıtları düz bir hata gövdesi kullanır:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Görüntü ve ücretsiz model sınırları, `Image rate limit reached` veya
`Free model rate limit reached` ile başlayan ve sınırın adını, onu yükselten yüklemeyi ve (ücretsiz modeller için) geçiş yapılacak ücretli modeli belirten bir mesaj döndürür. Protokol uyumlu uç noktalar, Anthropic veya Google hata yapısı gibi kendi hata zarfı içinde aynı `429` yanıtını döndürür. Sağlayıcı kaynaklı bir yanıt, uyumlu uç noktanın hata yapısını kullanabilir ve sağlayıcı hız sınırı başlıklarını içerebilir.

`Retry-After` ve kalan kota başlıkları garanti edilmez. `Retry-After` varsa, ona uyun. Aksi halde, jitter ile üstel geri çekilme ve maksimum deneme sayısı kullanın.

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

OpenAI SDK ayrıca `max_retries` üzerinden yerleşik yeniden denemeleri destekler. Yeniden denemelerin katmanlar arasında çoğalmaması için bilinçli olarak ya SDK yeniden denemelerini ya da uygulama içi bir yeniden deneme döngüsünü seçin.

## Yalnızca güvenli işlemleri yeniden deneyin {#retry-only-safe-operations}

Tekrarlanan bir çıkarım isteği ikinci bir üretim oluşturabilir ve ek maliyet doğurabilir. Yalnızca uygulamanız yeniden üretimi kabul ediyorsa yeniden deneyin. Bir durum değiştiren isteği, işlem idempotency belgelendirmedikçe veya uygulamanız ilk denemenin başarısız olmadığını kanıtlayamadıkça otomatik olarak yeniden denemeyin.

Akışlı isteklerde, bir `429` normalde akış başlamadan önce gelir. Baytlar geldikten sonra, bir bağlantı kopmasını hız sınırı hatası varsaymak yerine kesintiye uğramış bir üretim olarak değerlendirin. Kısmi çıktıyı ürün gereksinimlerinize göre koruyun veya atın; yeniden başlatmak yeni bir üretim oluşturur.

## İş hacmini kontrol edin {#control-throughput}

- Sınırsız bir toplu işi bir anda serbest bırakmak yerine eşzamanlılığı sınırlandırın.
- Ani yük oluşturan işleri kuyruğa alın ve gönderim hızını yumuşatın.
- Yinelenen isteklerden kaçının ve gizlilik ile güncellik gereksinimleri izin verdiğinde yeniden kullanılabilir sonuçları önbelleğe alın.
- Sahiplik, harcama kontrolleri ve iptal için ayrı anahtarlar kullanın; platform sınırlarını aşmak için değil.
- Sorun gidermek için uç noktayı, modeli, HTTP durumunu ve temizlenmiş hata gövdesini kaydedin.
- Bir iş yükü hesap seviyesinin sağladığından daha yüksek bir sınır gerektiriyorsa SandBase desteğiyle iletişime geçin.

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

Eşzamanlılık, dakika başına istek sayısıyla aynı şey değildir. Gözlemlenen gecikmeye ve hesap seviyenizin
sınırlarına göre her ikisini de ayarlayın.

::: info Günlük ücretsiz API çağrıları
Kuruluşun UTC günü başına 100 ücretsiz veri API çağrısı bir faturalama hakkıdır, hız sınırı değildir. Bunun üzerindeki çağrılar
reddedilmek yerine çağrı başına ücretlendirilir. Bkz. [Günlük ücretsiz API çağrıları](/guides/billing#daily-free-api-calls).
:::

::: tip Eşzamanlılık
Görev gönderimleri, kuruluşunuzun hesap seviyesine bağlı olarak aynı anda çalıştırabileceği görev sayısıyla da sınırlıdır:
Bronze ve Silver seviyelerinde `POST /v1/run` ve `/v1/api/*` üzerindeki her model türü ve her uç noktadaki video görevleri.
Bu `429`, `organization concurrency limit exceeded` der ve bir zamanlayıcıya bağlı olarak değil, çalışan bir görev tamamlandığında temizlenir. Bkz.
[Concurrency limits](/guides/concurrency-limits).
:::

## İlgili rehberlik {#related-guidance}

- [Hata işleme](/guides/error-handling)
- [Akış](/guides/streaming)
- [API hata referansı](/api-reference/errors)
- [API anahtarları](/getting-started/api-keys)
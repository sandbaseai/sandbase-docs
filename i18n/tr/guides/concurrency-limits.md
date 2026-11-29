---
i18nSource: 7ac5e20719822439
title: Eşzamanlılık sınırları
description: Kuruluşunuzun aynı anda kaç görev çalıştırabileceği, sınırın hesap seviyenizle nasıl ölçeklendiği ve video gönderimlerinde 429 ve 402 hatalarının nasıl ele alınacağı.
---

# Eşzamanlılık limitleri {#concurrency-limits}

Eşzamanlılık limitleri, kuruluşunuzun aynı anda ilerlemede tutabileceği görev sayısını kontrol eder. Her kuruluşun bir hesap seviyesi vardır ve bu seviye eşzamanlılık limitini belirler. Limiite ulaştığınızda, aşağıda kontrol edilen uç noktalara yapılan yeni gönderimler, çalışan görevlerinizden biri tamamlanana kadar `429` ile reddedilir. Kuyruğa alınmazlar.

Limit, tüm API anahtarları genelinde, kuruluşun tamamı için geçerlidir. Hangi gönderimlerin kontrol edildiği uç noktaya bağlıdır:

- `POST /v1/run` ve `/v1/api/{vendor}/...` üzerinden yapılan Platform API çağrıları, Bronze ve Silver seviyelerinde görüntü, ses, LLM ve veri API işlemleri dahil tüm model türleri için kontrol edilir. Gold ve Platinum seviyelerinde yalnızca video görevleri sayılır.
- Chat Completions, Responses, Messages, OpenAI Images ve protokol uyumlu Gemini ile Volcengine uç noktaları gibi diğer uç noktalar yalnızca video gönderimlerini kontrol eder.

## Nasıl çalışır {#how-it-works}

Kontrol edilen bir görev gönderdiğinizde, SandBase kuruluşunuzun şu anda ilerlemede olan görevlerini sayar; yani `pending` veya `running` durumundaki görevleri. Bu sayı zaten limitinize ulaştıysa, gönderim hemen `429` ile reddedilir. Hiçbir görev oluşturulmaz ve hiçbir ücret alınmaz.

Bronze ve Silver seviyelerinde sayı, yalnızca videoyu değil, kuruluşunuzdaki ilerlemedeki tüm istekleri kapsar. Kontrol edilen bir görev gönderdiğinizde hâlâ açık olan bir akışlı chat completion bir slot kullanır. Aynı kuruluş uzun süren akışlı sohbetler ve video işleri çalıştırıyorsa, kapasite planlarken bunların hepsini hesaba katın. Gold ve Platinum seviyelerinde yalnızca ilerlemedeki video görevleri sayılır.

Bir görev son duruma (`completed`, `failed`, veya `timeout`) ulaşır ulaşmaz bir slot boşalır. Sizin tarafınızda serbest bırakmanız gereken bir şey yoktur. Slotlar görevler tamamlandığında, bir zamanlayıcıya göre değil, boşaldığı için bu `429`, dakikaya bağlı bir [rate limit](/guides/rate-limiting) ile aynı değildir. Sabit bir süre beklemek bir slotun açılacağını garanti etmez. Bunun yerine kendi görevlerinizden birinin bitmesini bekleyin.

## Varsayılan limitler {#default-limits}

Her yeni kuruluş **Bronze** seviyesinde başlar ve 2 eşzamanlı görev limitine sahiptir. Seviyeniz, tek bir başarılı top-up tutarına göre otomatik olarak yükselir.

| Seviye | Tek top-up | Eşzamanlılık |
|-------|---------------|-------------|
| Bronze | Varsayılan | 2 görev |
| Silver | $10 veya daha fazla | 10 görev |
| Gold | $100 veya daha fazla | 20 video |
| Platinum | $500 veya daha fazla | 100 video |
| Diamond | Satış ekibiyle iletişime geçin | Özel |

- **Tek top-up, toplam birikim değil.** İki adet $60 top-up sizi Silver seviyesinde tutar. Tek bir $100 top-up sizi Gold seviyesine yükseltir.
- **Yalnızca yükseltmeler.** Daha sonraki, daha küçük bir top-up seviyenizi asla düşürmez.
- **Yalnızca ücretli top-up'lar.** Tanıtım kredileri, kayıt kredileri ve kuponlar seviyenizi değiştirmez.
- **Hemen yürürlüğe girer.** Ödeme başarılı olduktan sonra yeni limitler bir sonraki isteğinize uygulanır.
- **Gold ve Platinum yalnızca videoları sayar.** Diğer çalışan görevler slotlarınızı kullanmaz. LLM ve görüntü istekleri için dakikaya bağlı limitler [Rate limits](/guides/rate-limiting#default-limits-by-account-level) bölümünde listelenmiştir.

## Limitinizi artırma {#increasing-your-limit}

Limitinizi yükseltmenin en doğrudan yolu, yukarıdaki tabloda bir sonraki eşiğe ulaşan tek bir top-up yapmaktır.

100'den fazla eşzamanlı video için veya aylık kredi limiti için, **Diamond** seviyesi hakkında [contact sales](https://www.sandbase.ai/contact-sales) ile iletişime geçin ya da [contact@sandbase.ai](mailto:contact@sandbase.ai) adresine e-posta gönderin. Diamond limitleri, iş yükünüz için SandBase satış ekibiyle mutabık kalınır. Seviye, SandBase ekibi tarafından ayarlanır ve top-up'larla asla değiştirilmez.

## Video gönderimlerinde kredi kontrolü {#credit-check-on-video-submissions}

Eşzamanlılık kontrolüne ek olarak, SandBase her video görevini kabul etmeden önce maliyetini tahmin eder. Tahmin, kullanılabilir kredinizden (bakiye artı varsa kredi limiti) fazlaysa, gönderim `402` ile reddedilir. Hiçbir görev oluşturulmaz ve hiçbir ücret alınmaz.

- Her gönderim, mevcut bakiyenize göre kontrol edilir. Hâlâ çalışan görevler henüz ücretlendirilmemiştir, bu yüzden aynı anda birkaç video gönderirken pay bırakın.
- Bir modelin fiyatı, yalnızca çalıştıktan sonra ortaya çıkan çıktıya bağlıysa, maliyet önceden tahmin edilemez. Gönderim kabul edilir ve görev tamamlandığında normal şekilde ücretlendirilir.

## Eşzamanlılık hatalarını ele alma {#handling-concurrency-errors}

### 429: eşzamanlılık limitine ulaşıldı {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

`Retry-After` başlığı gönderilmez. Limit önceden bilindiği için en güvenilir yaklaşım onu hiç aşmamaktır. İstemci tarafında aynı anda yürüttüğünüz video görevlerinin sayısını sınırlandırın ve bir sonrakini yalnızca önceki görevlerden biri tamamlandıktan sonra gönderin:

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

Yine de bir `429` alırsanız, örneğin aynı kuruluşta başka bir hizmet de gönderim yapıyorsa, geri çekilin ve yeniden deneyin. Jitter ile üstel geri çekilme kullanın ve dar bir döngüde yeniden denemek yerine sınırlı sayıda denemeden sonra vazgeçin.

### 402: bu video için yeterli kredi yok {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Yeniden denemeyin. Top-up yapın ya da daha kısa süreli veya daha düşük çözünürlüklü, daha az maliyetli bir seçenek seçin.

### Uyumlu API'ler {#compatible-apis}

Protokol uyumlu uç noktalar bu hataları kendi yerel biçimlerinde döndürür. Örneğin, Volcengine uyumlu `/api/v3/contents/generations/tasks` uç noktası `429` için `RateLimitExceeded` ve `402` için `AccountOverdueError` döndürür.

## İlgili {#related}

- [Rate limits](/guides/rate-limiting): dakikaya bağlı istek limitleri
- [Pricing](/guides/billing): krediler ve top-up'lar
- [Errors](/api-reference/errors): tüm hata kodları
---
i18nSource: 1ca587f67952664e
title: API Kimlik Doğrulaması
description: SandBase API'lerini Bearer belirteçleri ve desteklenen protokolle uyumlu API anahtarı başlıklarıyla kimlik doğrulayın.
---

# Kimlik Doğrulama {#authentication}

SandBase, genel API isteklerini doğrulamak için API anahtarları kullanır. Bu sayfa, desteklenen entegrasyon yöntemlerini ve anahtar yönetimi uygulamalarını kapsar. Console kimlik doğrulaması ve onun dahili API'leri, genel API sözleşmesinin bir parçası değildir.

## Kimlik Doğrulama Yöntemleri {#authentication-methods}

Standart SandBase `/v1/*` uç noktaları bir Bearer token gerektirir. Anthropic Messages ve Google Gemini uyumlu işlemler de kendi SDK uyumlu API anahtarı konumlarını kabul eder.

### Bearer token {#bearer-token}

Anahtarı `Authorization` başlığına ekleyin:

```http
Authorization: Bearer sk-your-api-key
```

Bu, OpenAI uyumlu SDK'lar tarafından kullanılan standart yöntemdir.

### Anthropic Messages: x-api-key başlığı {#anthropic-messages-x-api-key-header}

Anahtarı `x-api-key` başlığına ekleyin:

```http
x-api-key: sk-your-api-key
```

Bu başlık yalnızca `POST /v1/messages` tarafından desteklenir. Diğer genel uç noktalar bunu ayıklamaz; Chat Completions, `/v1/run` ve kaynak API'leri için Bearer kimlik doğrulamasını kullanın.

### Öncelik {#priority}

Yalnızca `POST /v1/messages` için, her iki başlık da mevcut olduğunda `x-api-key` önceliklidir.

### Google Gemini uyumlu API anahtarları {#google-gemini-compatible-api-keys}

Gemini GenerateContent ve Interactions işlemleri `x-goog-api-key`, `Authorization: Bearer …` veya `key` sorgu parametresini, bu öncelik sırasıyla kabul eder. Sorgu dizesi kimlik bilgileri günlüklerde ve tarayıcı geçmişinde görünebileceğinden bir başlık kullanmayı tercih edin. Desteklenen yollar için [Google Gemini](/api-reference/gemini-generate-content) ve [Gemini Interactions](/api-reference/gemini-interactions) sayfalarına bakın.

### Ayıklama Mantığı {#extraction-logic}

Standart uç noktalar yalnızca `Authorization: Bearer <key>` okur. Anthropic Messages ara yazılımı önce `x-api-key` okur, ardından Bearer başlığına geri döner. Agents platformu kaynakları `Authorization: Bearer` veya `X-API-Key` kabul eder (aşağıya bakın). [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) de her iki başlığı kabul eder ve ikisi de mevcutsa Bearer başlığını kullanır. Desteklenen bir kimlik bilgisinin eksik olması `401 Unauthorized` döndürür.

### Agents platformu kaynakları {#agents-platform-resources}

`/v1/agents*` ( `/v1/agents/sessions*` dahil), `/v1/mcp-connections*`, `/v1/secrets*`,
ve `/v1/skills*` anahtarı her iki başlıkta da kabul eder:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Hem `Authorization: Bearer` hem de `X-API-Key` gönderilirse, aynı anahtarı taşımalıdırlar; farklı değerler `401 unauthorized` döndürür. Başlıklardan herhangi birinin tekrarlanması da 401 döndürür.
- `OpenAI-Beta` isteğe bağlıdır. Mevcutsa `agents=v1` olmalıdır.
- Okuma istekleri `agents.read` iznini, yazma istekleri `agents.write` iznini gerektirir. Standart Console ile oluşturulan anahtarlar her ikisine de sahiptir. CLI Login anahtarları gibi kapsamı belirlenmiş SandBase tarafından verilen anahtarlar `403 insufficient_scope` döndürür.
- `402 spending_limit_exceeded`, anahtarın harcama limitinin veya kuruluş bakiyesinin tükendiği anlamına gelir.
- Hatalar, aşağıda gösterilen düz `{"error": "…"}` biçimi yerine [Agents hata zarfını](/api-reference/errors#agents-platform-errors) kullanır.

## API anahtarı biçimi {#api-key-format}

Console ile oluşturulan yeni API anahtarları şu biçimdedir:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Bileşen | Açıklama |
|-----------|-------------|
| `sk-` | Standart "secret key" öneki |
| `xxxx...` | 32 rastgele bayttan üretilen 64 onaltılık karakter |

Eski `sk-sb-...` anahtarları, süresi dolana veya iptal edilene kadar kullanılabilir olmaya devam eder. İstemciler, bir kimlik bilgisini öneki veya uzunluğuna göre reddetmek yerine anahtarları opak dizeler olarak ele almalıdır.

::: warning
API anahtarınızı istemci tarafı kodda, herkese açık depolarda veya günlüklerde asla açığa çıkarmayın. Ona bir parola gibi davranın.
:::

## API anahtarları oluşturma {#create-api-keys}

### Console üzerinden {#via-console}

1. [SandBase Console](https://www.sandbase.ai/console) adresinde oturum açın
2. **Developer → API Keys** bölümünü açın
3. **New key**'e tıklayın
4. Anahtara açıklayıcı bir ad verin (ör. "Production Backend", "Development")
5. Anahtarı hemen kopyalayın — bir daha gösterilmeyecektir

### Anahtar Özellikleri {#key-properties}

| Özellik | Açıklama |
|----------|-------------|
| Name | Tanımlama için insan tarafından okunabilir etiket |
| Organization | Bu anahtarın ait olduğu kuruluş |
| Enabled | Anahtarın etkin olup olmadığı |
| Spending Limit | Anahtar başına isteğe bağlı harcama üst sınırı |
| Expires At | İsteğe bağlı son kullanma tarihi |
| Created At | Anahtarın oluşturulduğu zaman |

Standart Console ile oluşturulan anahtarlar, belgelenmiş genel API'ye kuruluş düzeyinde erişim kullanır. CLI Login anahtarları gibi SandBase tarafından verilen kimlik bilgileri kısıtlı bir kapsam taşıyabilir. Console, standart anahtarlar için kullanıcı tarafından seçilen kapsamları göstermez.

## Anahtar yaşam döngüsü {#key-lifecycle}

### Döndürme {#rotation}

Bir anahtarı döndürmek için:

1. Console'da yeni bir anahtar oluşturun
2. Uygulamanızı yeni anahtarı kullanacak şekilde güncelleyin
3. Yeni anahtarın üretimde çalıştığını doğrulayın
4. Eski anahtarı iptal edin

::: tip
Kesinti yaşamamak için eski anahtarı iptal etmeden önce her zaman yeni anahtarı oluşturun.
:::

### İptal {#revocation}

İptal edilen anahtarlar yeni istekleri doğrulayamaz. API şu mesajla `401 Unauthorized` döndürür:

```json
{"error":"API key has been revoked"}
```

### Süre Dolması {#expiration}

Anahtarların isteğe bağlı bir son kullanma tarihi olabilir. Süresi dolmuş anahtarlar şu mesajla `401 Unauthorized` döndürür:

```json
{"error":"API key has expired"}
```

## Uç Nokta Kimlik Doğrulama Gereksinimleri {#endpoint-authentication-requirements}

| Uç Nokta | Kimlik Doğrulama Yöntemi | Açıklama |
|----------|--------------------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI uyumlu Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents platformu kaynakları |

SandBase Console ayrı bir tarayıcı kimlik doğrulama akışı kullanır. Dahili istekleri desteklenen genel uç noktalar değildir ve entegrasyonlar tarafından kullanılmamalıdır.

## Kuruluş İzolasyonu {#organization-isolation}

API anahtarları bir kuruluşa özeldir. Bir anahtarla kimlik doğrulaması yaptığınızda:

- Yalnızca kuruluşunuza ait kaynaklara erişebilirsiniz
- Kullanım ve faturalandırma kuruluş bazında izlenir

## Hata Yanıtları {#error-responses}

| HTTP Durumu | Mesaj | Neden |
|-------------|--------|-------|
| 401 | `missing API key in Authorization header` | Anahtar sağlanmadı |
| 401 | `invalid API key` | Anahtar veritabanında bulunamadı |
| 401 | `API key has been revoked` | Anahtar devre dışı bırakıldı |
| 401 | `API key has expired` | Anahtarın son kullanma tarihi geçti |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Anahtar düzeyinde harcama sınırına ulaşıldı; uç noktanın belgelenmiş hata sözleşmesini inceleyin |
| 403 | `API key is not authorized for this endpoint` | Kapsamı dışında bir uç noktada kapsamlı anahtar kullanıldı |

Bu mesajlar, `403` kapsam hataları hariç, düz `{"error":"<message>"}` gövdesi içinde gelir. Model ve hesap
uç noktalarında bunlar `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`
şeklini kullanır; Agents platformu kaynaklarında ise `code` `insufficient_scope` ile [Agents hata zarfını](/api-reference/errors#agents-platform-errors) kullanırlar.
## Güvenlik En İyi Uygulamaları {#security-best-practices}

### Yapın {#do}

- **Anahtarları ortam değişkenlerinde saklayın** — Anahtarları kaynak koduna asla gömülü yazmayın
- **Her ortam için ayrı anahtarlar kullanın** — Geliştirme, staging, production için farklı anahtarlar
- **Son kullanma tarihleri belirleyin** — Güvenlik politikanıza uygun bir rotasyon aralığı seçin
- **Kullanımı izleyin** — Beklenmeyen etkinlikler için Console’u kontrol edin
- **Yalnızca genel API erişimi gerektiren iş yükleri için standart anahtarlar kullanın** — Kapsamlı CLI Login kimlik bilgilerini yönetilen akışlarında tutun

### Yapmayın {#don-t}

- **Anahtarları sürüm kontrolüne commit etmeyin** — `.env` dosyasını `.gitignore` içine ekleyin
- **Bir anahtarı ilgisiz uygulamalar arasında paylaşmayın** — Ayrı anahtarlar rotasyonu ve olay müdahalesini daha güvenli hale getirir
- **Anahtarları istemci tarafı kodda açığa çıkarmayın** — Her zaman backend’iniz üzerinden proxy yapın
- **API anahtarlarını loglamayın** — Uygulama loglarında anahtarları maskeleyin

### Ortam Değişkeni Örneği {#environment-variable-example}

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

## Anahtara Göre Rate Limiting {#rate-limiting-by-key}

İstek limitleri, her organization için hesap seviyesine göre belirlenir ve tüm API anahtarları arasında paylaşılır; bu nedenle daha fazla
anahtar oluşturmak bunları artırmaz. API, kalan kota başlıklarını göndermez.

Limitler ve 429 yanıtlarının işlenmesi hakkında ayrıntılar için [Rate Limiting](/guides/rate-limiting) bölümüne bakın.
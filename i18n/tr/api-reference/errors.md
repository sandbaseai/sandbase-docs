---
i18nSource: 71b2b38016497f33
title: API Hataları
description: SandBase API hatalarını HTTP durum koduna, uç nokta ailesine, belgelenmiş yanıt yapısına ve yeniden deneme güvenliğine göre yönetin.
---

# API Hataları {#api-errors}

SandBase standart HTTP durum kodlarını kullanır, ancak tek bir evrensel hata gövdesi sunmaz. Önce HTTP durumuna göre dallanın, ardından çağırdığınız uç nokta için belgelenen yanıt şemasını ayrıştırın. Her hatanın `code`, `param`, `message` veya `request_id` içermesini zorunlu kılmayın.

## Yanıt biçimleri {#response-shapes}

Çekirdek ara yazılım ve birkaç `/v1/*` uç noktası düz bir hata döndürür:

```json
{"error":"organization rate limit exceeded"}
```

Agents platform kaynakları (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) sabit bir `code` içeren OpenAI tarzı bir nesne döndürür. Bkz. [Agents platform hataları](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API (`/events/webhooks*`) `{"code":<http status>,"message":"..."}` döndürür. Bkz. [Webhooks](/api-reference/webhooks#authentication-and-errors).

OpenAI uyumlu uç noktalar OpenAI uyumlu bir sarmalayıcıyı korur. `POST /v1/messages` ise Anthropic uyumlu bir sarmalayıcıyı korur:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Genel bir işlemin tam durum kodları ve şemaları için [OpenAPI specification](/openapi.yaml) kullanın.

## HTTP durum işleme {#http-status-handling}

| Durum | Tipik anlamı | İstemci eylemi |
|---|---|---|
| `400` | Geçersiz giriş veya desteklenmeyen parametre | İsteği, uç nokta ve seçilen model şemasını kullanarak düzeltin. |
| `401` | Eksik, geçersiz, iptal edilmiş veya süresi dolmuş kimlik bilgisi | Kimlik bilgisini değiştirin veya yenileyin; değiştirilmeden yeniden denemeyin. |
| `402` | İstek finanse edilemiyor veya bir harcama sınırına ulaşıldı | Yeniden denemeden önce bakiyeyi veya anahtar sınırını çözün. |
| `403` | Kimlik bilgisinin izni yoktur veya bir uyumluluk uç noktası harcama hatasını `403` olarak eşler | Uç noktaya özgü sarmalayıcıyı inceleyin ve yetkili bir anahtar kullanın. |
| `404` | Model veya kaynak çağıran için kullanılamıyor | Geçerli model ID veya kaynak ID'yi doğrulayın. |
| `409` | Kaynak durumu çakışması | Yeniden denemenin güvenli olup olmadığına karar vermeden önce en son durumu okuyun. |
| `422` | Anlamsal olarak geçersiz kaynak girişi | Belgelenen alan değerlerini düzeltin. |
| `429` | Kuruluşun dakika başına istek sınırı veya eşzamanlılık sınırı | İşlem tekrarlamak için güvenliyse, sınırlı geri çekilme ve jitter ile yeniden deneyin. |
| `500`, `502`, `503`, `504` | SandBase veya üst katman hatası | Yalnızca işlem tekrarlamak için güvenliyse yeniden deneyin. |

Bu tablodaki her durum her uç nokta için belgelenmez. İşlemin OpenAPI yanıt eşlemesi otoritatiftir.

## Kimlik doğrulama hataları {#authentication-errors}

Belgelenen kimlik doğrulama mesajları şunları içerir:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Kapsamı dışında kullanılan bir scoped key, bunun yerine iç içe bir gövdeyle `403` döndürür: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents platform kaynakları kendi sarmalayıcılarında aynı `code` değerini döndürür.

Standart uç noktalar için `Authorization: Bearer $SANDBASE_API_KEY` kullanın. `POST /v1/messages` ayrıca `x-api-key` kabul eder; protokol uyumlu Google uç noktaları kendi desteklenen anahtar başlıklarını belgeler.

İptal edilmiş bir anahtar yeniden etkinleştirilemez. Bir yedek oluşturun, kullanan uygulamayı güncelleyin, doğrulayın ve ardından eski anahtara kalan tüm referansları kaldırın.

## Hız sınırları {#rate-limits}

`organization rate limit exceeded` (`429`), kuruluşunuzun tüm API anahtarlarının paylaştığı LLM istekleri-dakika sınırına ulaştığı anlamına gelir. Varsayılan, hesap seviyenize bağlıdır; SandBase'in kuruluşunuz için ayarladığı bir sınır bunun yerine geçer. Görüntü ve ücretsiz model (`:free`) isteklerinin kendi dakika başına sınırları vardır; `429` mesajları `Image rate limit reached` veya `Free model rate limit reached` ile başlar ve sınırı ile onu yükselten top-up'ı adlandırır. Protokol uyumlu uç noktalar bu hataları kendi sarmalayıcılarında döndürür. Sayılar için bkz. [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

Bir yanıt `Retry-After` içeriyorsa, buna uyun. Aksi halde jitter ile sınırlı üstel geri çekilme kullanın. İstek yumuşatma kalıpları için bkz. [Rate limits](/guides/rate-limiting).

Görev gönderimlerinde iki ek kontrol vardır. `organization concurrency limit exceeded` (`429`), kuruluşunuzun zaten hesap seviyenizin izin verdiği kadar çok görevinin ilerlemede olduğu anlamına gelir; çalışan bir görev tamamlandığında temizlenir. Bronze ve Silver seviyelerinde bu, `POST /v1/run` ve `/v1/api/*` üzerindeki her model türü için ve diğer uç noktalardaki video gönderimleri için geçerlidir. Gold ve Platinum'da yalnızca video görevleri sayılır. `insufficient credit for estimated video cost` (`402`), tahmini maliyetin bakiyeniz artı kredi limitinizden fazla olduğu anlamına gelir; yeniden denemeden önce yükleme yapın. Bkz. [Concurrency limits](/guides/concurrency-limits).

## Yeniden deneme güvenliği {#retry-safety}

Bu karar sırasını kullanın:

1. İşlemin zaten dışarıdan görünür bir etki üretip üretmediğini belirleyin.
2. Değiştirilmemiş bir `400`, `401`, `402`, `403`, `404` veya `422` isteğini yeniden denemeyin.
3. `409` için, yeniden denemeden önce geçerli kaynak durumunu okuyun.
4. `429` ve geçici `5xx` yanıtlarını yalnızca küçük, sınırlı sayıda yeniden deneyin.
5. Bir create, trigger, upload veya external-action isteğini tekrarlamadan önce, işlemin idempotent olduğunu veya uygulamanızın kopyaları uzlaştırabildiğini doğrulayın.

Uygun bir gecikme şudur:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Agents platforması hataları {#agents-platform-errors}

Agents, Sessions, Skills, MCP bağlantıları ve Secrets tek bir zarf döndürür. Çoğu kod için `message`, sabit ve güvenli bir cümledir; `invalid_request`, hangi giriş şeklinin veya seçeneğin desteklenmediği gibi kısa bir açıklama içerebilir. `message` yerine `code` üzerinden dallanma yapın.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type`, 401 için `authentication_error`, 5xx için `server_error` ve diğer durumlarda `invalid_request_error` olur.

| HTTP | `code` | Anlamı | Ne yapmalı |
|---|---|---|---|
| 400 | `invalid_request` | Bozuk veya bilinmeyen alanlar, doğrulama başarısızlığı ya da desteklenmeyen bir seçenek | İsteği düzeltin; değiştirmeden yeniden denemeyin |
| 400 | `skill_not_found` | Başvurulan bir Skill veya sürüm kullanılamıyor | Agent'ın `skills` değerini düzeltin |
| 401 | `unauthorized` | Eksik, geçersiz veya çakışan API key başlıkları | `Authorization` / `X-API-Key` değerlerini kontrol edin |
| 402 | `spending_limit_exceeded` | Key harcama limiti veya organization bakiyesi tükendi | Kredi ekleyin veya limiti yükseltin |
| 403 | `insufficient_scope` | Key kapsamlıdır ve Agents kaynaklarını kullanamaz | Standart bir Console ile oluşturulmuş key kullanın |
| 403 | `org_disabled` | Organization'ın Agents çalıştırmasına izin verilmiyor | Destek ile iletişime geçin |
| 404 | `not_found` | Kaynak organization'ınızda mevcut değil | ID'yi kontrol edin |
| 409 | `conflict` | Eski `row_version`, değişikliğe izin vermeyen bir durum veya farklı bir body ile yeniden kullanılan bir `Idempotency-Key` | Kaynağı yeniden okuyun, sonra karar verin |
| 409 | `session_input_pending` | Önceki giriş hâlâ iletiliyor | Bekleyin; yeni bir key ile yeniden göndermeyin |
| 409 | `session_input_expired` | Giriş kabul süresi doldu | Tekrar göndermeden önce geçmişi inceleyin |
| 409 | `session_environment_unavailable` | Yürütme ortamı kullanılamıyor | Bekleyin veya yeni bir Session oluşturun |
| 413 | `request_too_large` | İstek body'si veya ondan dondurulan Session yapılandırması boyut sınırını aşıyor | Daha küçük bir body gönderin; değiştirmeden yeniden denemeyin |
| 429 | `quota_exceeded` | Agents kotası aşıldı | Daha sonra yeniden deneyin |
| 502 | `executor_rejected`, `executor_contract_error` | Yürütme katmanı isteği reddetti veya beklenmedik şekilde yanıt verdi | Agent yapılandırmasını kontrol edin, sonra yeniden deneyin |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Bir bağımlılık geçici olarak kullanılamıyor | Geri çekilme ile ve aynı `Idempotency-Key` ile yeniden deneyin |

`skill_runtime_incompatible` da görünebilir; bu, `internal error` mesajıyla 503 olarak döndürülür.

## Akış hataları {#streaming-failures}

Bir akış başladıktan sonra, bir hata yeni bir HTTP yanıtı yerine o protokolün akış biçiminde gelebilir. Akışı eksik kabul edin, uygulamanızın ihtiyaç duyduğu kısmi çıktıyı saklayın ve yalnızca isteği yeniden oluşturmak güvenliyse yeniden deneyin. Her sağlayıcının aynı terminal olayı veya bitiş nedenini ürettiğini varsaymayın.

## Operasyonel hata ayıklama {#operational-debugging}

Endpoint'i, HTTP durumunu, seçilen modeli veya kaynak ID'sini, zaman damgasını ve sunucu tarafından döndürülen güvenli herhangi bir istek tanımlayıcısını kaydedin. Authorization başlıklarını, API key'leri, credential değerlerini veya hassas prompt içeriğini asla loglamayın.

Organization istek geçmişini incelemek için [Developer → Activities](https://www.sandbase.ai/console/activities) kullanın. Kalıcı bir hatayı bildirirken, temizlenmiş istek metadata'sını ve yeniden üretilebilen en küçük isteği ekleyin.

## Ayrıca bakınız {#see-also}

- [Kimlik doğrulama](/api-reference/authentication)
- [Hatalar ve yeniden denemeler](/guides/error-handling)
- [Rate limits](/guides/rate-limiting)
- [AI tarafından okunabilir Hata Kılavuzu](/for-agents/errors)
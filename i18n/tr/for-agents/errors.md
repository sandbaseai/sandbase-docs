---
i18nSource: 5a1c3cd4c6fe37bc
title: Yapay Zeka Tarafından Okunabilir Hata Kılavuzu
description: SandBase API hatalarını uç nokta ailesine, HTTP durumuna, yeniden deneme güvenliğine ve belgelenmiş yanıt yapısına göre yönetin.
---

# AI istemcileri için hata işleme {#error-handling-for-ai-clients}

SandBase tek bir evrensel hata şeması sunmaz. Önce HTTP durumuna göre dallanın, ardından uç nokta ailesi için belgelenen yanıt yapısını ayrıştırın.
Her yanıtın `code`, `param`, `request_id` veya belirli bir mesaj dizesi içerdiğini varsaymayın.

## Genel yanıt yapıları {#public-response-shapes}

Çekirdek `/v1/*` ara katmanı ve bazı model veya kaynak uç noktaları düz bir hata döndürür:

```json
{"error":"organization rate limit exceeded"}
```

Agents platformu kaynakları (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) sabit bir `code` içeren OpenAI tarzı bir nesne döndürür. Bkz. [Agents platformu hataları](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI uyumlu geçitler OpenAI uyumlu bir zarfı korur. `POST /v1/messages`, Anthropic uyumlu zarfı korur:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP durum işleme {#http-status-handling}

| Durum | Anlamı | İstemci eylemi |
|---|---|---|
| `400` | Geçersiz giriş veya desteklenmeyen parametre | Seçilen uç nokta ve model şemasını kullanarak isteği düzeltin. |
| `401` | Eksik, geçersiz, iptal edilmiş veya süresi dolmuş kimlik bilgisi | Kimlik bilgisini değiştirin veya yenileyin; değiştirilmeden yeniden denemeyin. |
| `402` | İstek finanse edilemiyor veya bir harcama sınırına ulaşıldı | Yeniden denemeden önce faturalandırma veya anahtar sınırlarını çözün. |
| `403` | Kimlik bilgisinin izni yoktur veya bir uyumluluk yüzeyi harcama hatasını 403'e eşler | Belgelenen zarfı inceleyin ve yetkili bir anahtar kullanın. |
| `404` | Model veya kaynak bulunamadı | Geçerli model adını veya kaynak kimliğini doğrulayın. |
| `409` | Kaynak durumu çakışması | Yeniden denemenin güvenli olup olmadığına karar vermeden önce en son kaynak durumunu okuyun. |
| `429` | Kurumun dakika başına istek sınırı veya eşzamanlılık sınırı | Sınırlı üstel geri çekilme ve jitter ile yeniden deneyin. |
| `500`, `502`, `503`, `504` | SandBase veya üst katmandan geçici hata | Yalnızca işlemi tekrarlamak güvenliyse yeniden deneyin. |

## Kimlik doğrulama ve oran sınırı mesajları {#authentication-and-rate-limit-messages}

Belgelenen kimlik doğrulama mesajları şunları içerir:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Kapsamı dışında kullanılan bir scoped key, bunun yerine iç içe bir gövdeyle `403` döndürür: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Agents platformu kaynakları kendi zarflarında aynı `code` değerini döndürür.

LLM oran sınırı mesajı `organization rate limit exceeded` şeklindedir (kurumun, tüm API anahtarları arasında paylaşılan dakika başına istek sınırı).
Görsel ve ücretsiz model (`:free`) sınırları, sınırı ve onu yükselten top-up'ı adlandıran bir mesaj döndürür. Bir `429` yanıtı şu anda `Retry-After` veya `X-RateLimit-*` başlıklarını içermez. Varsayılanlar hesap seviyesine bağlıdır; bkz. [Oran sınırları](/guides/rate-limiting#default-limits-by-account-level) ve
[Eşzamanlılık sınırları](/guides/concurrency-limits#default-limits).

## Model ve kaynak arama {#model-and-resource-lookup}

Etkin model kimliklerini keşfetmek için `GET /v1/models` kullanın ve yürütmeden önce bir modeli incelemek için `GET /v1/models/{id_or_name}` kullanın.
Bir kaynak kimliğini opak olarak ele alın ve ilgili listeleme veya get işlemiyle doğrulayın. Bir kimlik önekinden farklı bir yoklama URL'si oluşturmayın.

## Yeniden deneme algoritması {#retry-algorithm}

Sınırlı üstel geri çekilme ve jitter kullanın:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Şu kuralları uygulayın:

- `429` için istemci tarafından hesaplanan bir gecikmeden sonra yeniden deneyin;
- geçici `5xx` yanıtlarını yalnızca küçük, sınırlı sayıda yeniden deneyin;
- değiştirilmemiş bir `400`, `401`, `402`, `403` veya `404` isteğini yeniden denemeyin;
- herhangi bir oluşturma, tetikleme veya harici eylem isteğini tekrarlamadan önce idempotency'yi kontrol edin;
- bir akış başarısız olduğunda kısmi çıktıyı koruyun ve devam etmenin mi yoksa yeniden başlatmanın mı güvenli olduğuna karar verin;
- son HTTP durumunu ve temizlenmiş uç nokta-özel hatayı çağırana iletin.

## Agents platformu hataları {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections ve Secrets tek bir zarf döndürür. Çoğu kod için `message`, sabit ve güvenli bir cümledir; `invalid_request`, hangi giriş şeklinin veya seçeneğin desteklenmediği gibi kısa bir açıklama içerebilir. `message` yerine `code` üzerinde dallanın.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type`, 401 için `authentication_error`, 5xx için `server_error` ve diğer durumlarda `invalid_request_error` olur.

| HTTP | `code` | Anlamı | Ne yapılmalı |
|---|---|---|---|
| 400 | `invalid_request` | Bozuk veya bilinmeyen alanlar, doğrulama başarısızlığı ya da desteklenmeyen bir seçenek | İsteği düzeltin; değiştirilmeden yeniden denemeyin |
| 400 | `skill_not_found` | Başvurulan bir Skill veya sürüm mevcut değil | Agent'ın `skills` alanını düzeltin |
| 401 | `unauthorized` | Eksik, geçersiz veya çakışan API key başlıkları | `Authorization` / `X-API-Key` kontrol edin |
| 402 | `spending_limit_exceeded` | Anahtar harcama sınırı veya kurum bakiyesi tükendi | Kredi ekleyin veya sınırı yükseltin |
| 403 | `insufficient_scope` | Anahtar kapsamlıdır ve Agents kaynaklarını kullanamaz | Console tarafından oluşturulmuş standart bir anahtar kullanın |
| 403 | `org_disabled` | Kurumun Agents çalıştırmasına izin verilmiyor | Destek ile iletişime geçin |
| 404 | `not_found` | Kaynak, kurumunuzda mevcut değil | Kimliği kontrol edin |
| 409 | `conflict` | Eski `row_version`, değişikliğe izin vermeyen bir durum veya farklı bir gövdeyle yeniden kullanılan bir `Idempotency-Key` | Kaynağı yeniden okuyun, sonra karar verin |
| 409 | `session_input_pending` | Önceki giriş hâlâ iletiliyor | Bekleyin; yeni bir anahtarla yeniden göndermeyin |
| 409 | `session_input_expired` | Giriş kabul süresi doldu | Tekrar göndermeden önce geçmişi inceleyin |
| 409 | `session_environment_unavailable` | Yürütme ortamı kullanılamıyor | Bekleyin veya yeni bir Session oluşturun |
| 413 | `request_too_large` | İstek gövdesi veya ondan dondurulan Session yapılandırması boyut sınırını aşıyor | Daha küçük bir gövde gönderin; değiştirilmeden yeniden denemeyin |
| 429 | `quota_exceeded` | Agents kotası aşıldı | Daha sonra yeniden deneyin |
| 502 | `executor_rejected`, `executor_contract_error` | Yürütme katmanı isteği reddetti veya beklenmedik şekilde yanıt verdi | Agent yapılandırmasını kontrol edin, sonra yeniden deneyin |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Bir bağımlılık geçici olarak kullanılamıyor | Geri çekilme ile ve aynı `Idempotency-Key` ile yeniden deneyin |

`skill_runtime_incompatible` da görünebilir; 503 olarak ve `internal error` mesajıyla döndürülür.

## Akış başarısızlıkları {#streaming-failures}

Bir akış yanıtı başladıktan sonra, bir hata yeni bir HTTP durumu yerine protokolün akış biçiminde gelebilir. Akışı eksik olarak değerlendirin, kapatın, uygulamanın ihtiyaç duyduğu kısmi içeriği koruyun ve yalnızca isteği tekrarlamak güvenliyse yeniden deneyin.

## Ayrıca bkz. {#see-also}

- [Hata Kodları](/api-reference/errors) — genel yanıt biçimleri ve yaygın HTTP durumları
- [Oran sınırları](/guides/rate-limiting) — `429` işleme ve istek yumuşatma
- [Hatalar ve yeniden denemeler](/guides/error-handling) — uygulama kalıpları
- [Kimlik doğrulama](/api-reference/authentication) — desteklenen kimlik bilgileri ve anahtar yaşam döngüsü
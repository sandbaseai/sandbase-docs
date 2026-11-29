---
i18nSource: eadadb3edba4094d
title: Yapay Zeka Tarafından Okunabilir Dokümantasyon
description: Bir AI agent’ının SandBase API’sini keşfetmek ve kullanmak için ihtiyaç duyduğu her şey — tek sayfalık özet.
---

# Yapay Zeka Dostu API Genel Bakış {#ai-friendly-api-overview}

::: info Session contract
Bir Session (`ses_*`) bir kaydedilmiş Agent sürümünü çalıştırır; onu doğrudan `POST /v1/agents/sessions` ile oluşturun. Çalışma zamanı örnekleri dahili kalır ve hiçbir zaman döndürülmez.
:::

> Hem insanlar hem de AI agent'lar için kısa bir başvuru. LLM alımı için optimize edilmiş düz metin sürümleri için [`llms.txt`](https://www.sandbase.ai/docs/llms.txt) dosyasına bakın.

## SandBase nedir? {#what-is-sandbase}

SandBase bir AI agent altyapı platformudur. Tek bir API anahtarı, dil, görüntü, video, ses, arama ve veri genelinde etkinleştirilmiş Models ve API'lere, ayrıca Agent iş akışlarına erişebilir. Sabit bir sayıya güvenmek yerine mevcut kataloğu keşfedin.

## API Temel URL'si {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Kimlik Doğrulama {#authentication}

Tüm istekler bir Bearer token gerektirir:

```
Authorization: Bearer sk-YOUR_KEY
```

Anahtarınızı [Developer → API Keys](https://www.sandbase.ai/console/keys) adresinden alın.

## Hızlı Örnek {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Temel API'ler {#core-apis}

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI uyumlu sohbet; isteğe bağlı yetenekler seçilen modele bağlıdır |
| `POST` | `/v1/messages` | Anthropic uyumlu messages API |
| `POST` | `/v1/run` | Modeline özgü şemasını kullanarak bir model üretimi gönderin |
| `GET` | `/v1/run/{id}` | Asenkron üretim durumunu sorgulayın ve sonuçları alın |
| `GET` | `/v1/models` | Etkin mantıksal modelleri listeleyin; varsayılan olarak LLM türünü döner |
| `GET` | `/v1/models/{id_or_name}` | Model ayrıntılarını, şemayı, yetenekleri ve fiyatlandırmayı alın |
| `GET` | `/v1/tasks/{task_id}/cost` | Görev maliyetini ve kullanımını alın |

## Ek API Grupları {#additional-api-groups}

Temel üretim API'lerinin ötesinde, SandBase agent yaşam döngüsü yönetimi için API'ler sağlar. Yaygın iş akışları için [AI API Guide](./full) ve tam sözleşme için [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) bölümüne bakın.

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Kaydedilmiş Agent tanımlarını oluşturun ve sürümlendirin |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Bir Agent çalıştırın, girdi gönderin ve canlı olayları akıtın |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agent'ların bağladığı sürümlendirilmiş talimat paketleri |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Uzak HTTPS MCP araçları ve onların yalnızca yazma amaçlı Bearer token'ları |

Agents platform kaynakları `Authorization: Bearer` veya `X-API-Key` kabul eder ve başarısızlıkta `{"error":{"type","code","param","message"}}` döndürür.

## Fiyatlandırma Modeli {#pricing-model}

Kullandıkça öde. Fiyatlandırma modele özeldir ve bu sayfadan bağımsız olarak değişebilir:

- **Model pricing**: seçilen modelin geçerli formülünü ve birimlerini `model_card` içinden okuyun
- **Token pricing**: o model tarafından tanımlandığında giriş, çıkış, önbellek veya reasoning bileşenlerini içerebilir
- **Media and other operations**: istek başına, süre, çözünürlük veya diğer modele özgü birimleri kullanabilir
- **Data APIs** (search, social, scraping, e-commerce, finance): her organization UTC günü başına 100 ücretsiz çağrı alır, uygun data API'ler arasında paylaşılır; bundan sonra çağrılar engellenmez, çağrı başına ücretlendirilir. MCP'de uygun araçlar `sandbase_inspect` içinde `pricing.free_quota` gösterir ve `sandbase_account` `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`) döndürür. [Günlük ücretsiz API çağrıları](/guides/billing#daily-free-api-calls) bölümüne bakın.

Geçerli model ID'sini `GET /v1/models` ile keşfedin, ardından istek göndermeden önce `GET /v1/models/{id_or_name}` ile inceleyin. Fiyatlandırma veya cache indirimlerinin sağlayıcılar arasında paylaşıldığını varsaymayın.

Bir işlem bir task ID döndürdüğünde, kaydedilmiş maliyetini inceleyin:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Hız Sınırları {#rate-limits}

LLM, image ve ücretsiz model istekleri için dakika başına sınırlar ve concurrency limiti, organization'ın hesap seviyesine bağlıdır ve tüm API anahtarları arasında paylaşılır. [Rate limits](/guides/rate-limiting#default-limits-by-account-level) bölümüne bakın. `429` yanıtı quota veya `Retry-After` başlıklarını içermez; sınırlı
jitter ile exponential backoff kullanın. [Error Guide](./errors) bölümüne bakın.

---

## Daha Fazla Okuma {#further-reading}

- [AI API Guide](./full) — temel iş akışları, istek/yanıt biçimleri ve curl örnekleri
- [Models & Pricing](./models) — canlı model keşfi, fiyatlandırma ve yetenek rehberliği
- [Error Guide](./errors) — belgelenmiş yanıt biçimleri, HTTP işleme ve yeniden deneme güvenliği
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — makine tarafından okunabilir OpenAPI 3.1

## Düz Metin Sürümleri (AI agent'lar için) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Kısa özet (~60 satır) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Genişletilmiş AI odaklı API rehberi |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 makine tarafından okunabilir spesifikasyon |
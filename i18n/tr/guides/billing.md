---
i18nSource: 9b70935eb68b9dc1
title: Fiyatlandırma ve Kullanım
description: Güncel model fiyatlarını bulun, görev maliyetlerini inceleyin ve SandBase faturalandırmasını güvenle yönetin.
---

# Fiyatlandırma ve Kullanım {#pricing-and-usage}

SandBase, kullandıkça öde faturalandırma kullanır. Model kullanılabilirliği, fiyat formülleri, önbellek çarpanları ve yeteneklere özgü
ücretler bağımsız olarak değişebilir; bu nedenle entegrasyonlar kopyalanmış fiyat
tablolarına güvenmek yerine canlı meta verileri okumalıdır.

## Günlük ücretsiz API çağrıları {#daily-free-api-calls}

Her organizasyon, UTC günü başına 100 ücretsiz veri API çağrısı (arama, sosyal, scraping, e-ticaret, finans) alır. Bu
hak, uygun tüm veri API'leri ve organizasyonun tüm anahtarları arasında paylaşılır ve 00:00 UTC'de sıfırlanır. LLM'ler ve
medya modelleri uygun değildir. Bazı veri API'leri de uygun değildir: daha pahalı veya formül fiyatlı olanlar, örneğin bazı
batch uç noktaları, crawl uç noktaları, Xiaohongshu PGY ve Douyin Xingtu `kol-*` rotaları, ilk çağrıdan itibaren
faturalandırılır. Bir aracı kontrol etmek için `sandbase_inspect` çalıştırın: uygun araçlar `pricing.free_quota`
taşır ve bu özelliği olmayan araçlar her zaman faturalandırılır.

- Hak kapsamındaki çağrılar ücretlendirilmez ve bakiyesi sıfır olan bir organizasyon bunları yine de kullanabilir.
- 100. çağrıdan sonra, uygun çağrılar çalışmaya devam eder ve aracın gösterdiği fiyat üzerinden çağrı başına faturalandırılır. Hak
  tükendiği için reddedilmezler veya hız sınırına takılmazlar.
- Kullanılmayan çağrılar ertesi güne devretmez.

[SandBase MCP araçlarında](/setup/), `sandbase_inspect` uygun araçları `pricing.free_quota`
(`daily_limit`, `scope`, `resets`) ile işaretler. `sandbase_account` bugünün hakkını `free_api_quota` olarak
`daily_limit`, `used_today`, `remaining` ve `resets_at` ile döndürür; sayaç
geçici olarak kullanılamadığında `used_today` ve `remaining` atlanır. Bir çalışma sonuçlandıktan sonra, `sandbase_run` ve `sandbase_run_get` `free_quota_status` bildirir:
`free` (hak kapsamında), `overage` (hak tükendikten sonra faturalandırıldı) veya `degraded` (hak sayacı kullanılamadığı için ücretlendirilmedi).

## Faturalandırmayı Console'da yönetin {#manage-billing-in-the-console}

Bakiyenizi görüntülemek, kredi satın almak, otomatik bakiye yükleme ayarlamak, kupon kullanmak ve organizasyonunuz için kullanılabilir faturalandırma ayarlarını yönetmek için **Developer → Billing** bölümünü kullanın. Organizasyon düzeyinde istek, token ve maliyet özetleri için **Developer → Activities → Usage** bölümünü açın.

::: info Genel API sınırı
Bakiye, bakiye yükleme, faturalandırma dışa aktarma ve organizasyon genelindeki kullanım uç noktaları şu anda desteklenen genel API'nin parçası değildir. Console ağ isteklerini otomatikleştirmeyin veya dahili Console rotalarına güvenmeyin.
:::

## Geçerli model fiyatlandırmasını okuyun {#read-current-model-pricing}

Önce etkin bir model keşfedin:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Ardından tam model kartını isteyin:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Liste uç noktası keşif için optimize edilmiştir ve ayrıntılı token, önbellek ve muhakeme fiyatlarını kasıtlı olarak atlar.
Seçilen modelin ayrıntılı fiyatlandırmasını detay yanıtındaki `model_card` içinden okuyun. Her LLM, medya modeli, gömme modeli veya API yeteneği için geçerli olan evrensel bir formül yoktur.

## Bir görevin kaydedilmiş maliyetini kontrol edin {#check-one-task-s-recorded-cost}

Bir işlem bir görev kimliği döndürdüğünde, uzlaştırma kaydını sorgulayın:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Yanıt, geçerli `cost` ile `estimated_cost` arasındaki farkı belirtir ve uzlaştırmanın nihai olup olmadığını bildirir. `settled` `true` olana kadar faturalandırma mutabakatı için `cost` değerini kullanmayın. Görev kayıtları, muhasebe defteri değil, operasyonel arama verileridir. Mutabakat ve daha uzun vadeli kayıtlar için **Developer → Activities → Usage** altında bulunan faturalandırma kayıtlarını ve CSV dışa aktarımlarını kullanın.

## Maliyet kontrolü uygulamaları {#cost-control-practices}

- Yeni bir iş yükü başlatmadan önce geçerli model kartını çözümleyin.
- `capability_tags`, `supported_modes` ve `unified_schema` değerlerini kontrol edin; daha ucuz alternatifler yalnızca gerekli giriş ve çıkış davranışını desteklediklerinde faydalıdır.
- Gereksiz prompt bağlamını sınırlayın ve seçilen model destekliyorsa uygun bir çıkış token sınırı belirleyin.
- Önbelleği modele özgü kabul edin. Sağlayıcı genelinde bir indirim varsaymak yerine model kartını ve dönen kullanım alanlarını kontrol edin.
- Görev kimliklerini yalnızca görev maliyeti araması için kaydedin; eşzamansız `/v1/run` işleri için dönen opak run kimliğini kaydedin ve yalnızca durum `pending` veya `running` iken `GET /v1/run/{id}` sorgulayın.
- Organizasyonunuz için Console'da sunulan harcama kontrollerini kullanın.

## Ödeme hataları {#payment-errors}

Bir API işlemi, organizasyon isteği finanse edemediğinde HTTP `402` döndürebilir. Hata sarmalları API uyumluluk yüzeyine göre değişir; bu nedenle tek bir mesaj dizesiyle eşleştirmek yerine HTTP durumunu ve belgelenmiş hata nesnesini işleyin. Console'da faturalandırma sorununu çözdükten sonra, işlemin idempotency ve kurtarma kurallarına göre yeniden deneyin.

Video gönderimleri de başlamadan önce tahmini maliyetlerine göre kontrol edilir. Tek seferde yapılan $10 veya daha büyük bir bakiye yükleme, hesap seviyenizi yükseltir; bu da aynı anda daha fazla görevin çalışmasına ve dakikada daha fazla isteğe izin verir. Bkz. [Concurrency limits](/guides/concurrency-limits) ve [Rate limits](/guides/rate-limiting).

Geçerli genel sözleşmeler için [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost) ve
[Errors](/api-reference/errors) bölümlerine bakın.
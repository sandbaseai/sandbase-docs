---
i18nSource: a10fbae3778d48b2
title: Faturalandırma ve krediler
description: SandBase kuruluş bakiyesini inceleyin, Stripe veya Airwallex ile kredi satın alın, otomatik bakiye yüklemeyi ayarlayın, kuponları kullanın ve API anahtarı harcama kontrollerini anlayın.
---

# Faturalandırma ve krediler {#billing-and-credits}

Bu sayfa, [SandBase Console](https://www.sandbase.ai/console) içindeki faturalandırma yönetimini kapsar. Ücretler ve maliyet optimizasyonu için [Pricing](/guides/billing) bölümüne bakın.

SandBase, desteklenen iş yüklerini kuruluş bakiyesinden faturalandırır. Güncel fiyatlar, teklifler, ödeme sağlayıcıları,
minimum yükleme tutarları ve bölgesel kullanılabilirlik Console’da gösterilir ve bu
kılavuzdan bağımsız olarak değişebilir.

## Bakiye {#balance}

[Developer → Billing](https://www.sandbase.ai/console/billing) sayfasını açın. **Credits** sayfası, etkin kuruluşun:

| Öğe | Anlamı |
|------|--------|
| **Available balance** | Models ve API’ler genelinde kullanıma hazır bakiye |
| **Credit limit** | Workspace harcama ödeneği |
| **Current level** | Hesap kademesi; [concurrency](/guides/concurrency-limits) ve dakika başına [rate limits](/guides/rate-limiting) değerlerini belirler |

Aynı bakiye, Console Dashboard’daki **Balance** kartında ve oturum açtığınızda site başlığında görünür.
Promosyonlar ve ödeme koşulları için Console’u tek doğruluk kaynağı olarak kabul edin; dahili ağ
isteklerini otomatikleştirmeyin.

## Kredi satın al {#buy-credits}

1. [Billing](https://www.sandbase.ai/console/billing) sayfasını açın ve **Credits go to** alanının finanse etmek istediğiniz workspace’i gösterdiğini doğrulayın.
2. **Buy credits** altında, önceden tanımlı bir tutar seçin veya USD cinsinden bir **Custom amount** girin. Minimum yükleme tutarı sayfada gösterilir.
3. Birden fazla **Payment provider** sunuluyorsa, **Stripe** (küresel kartlar ve cüzdanlar) veya **Airwallex** (kartlar ve yerel ödeme yöntemleri) seçin.
4. Önizlemede **Pay**, **Bonus** ve **Receive** bilgilerini inceleyin, ardından **Continue with Stripe** (veya seçtiğiniz sağlayıcı) seçeneğini seçin ve barındırılan ödeme sürecini tamamlayın.
5. Maliyete duyarlı bir iş yükünü başlatmadan önce **Credit transactions** altında güncellenmiş bakiyeyi doğrulayın.

SandBase kart bilgilerini asla saklamaz; ödeme sayfasını sağlayıcı barındırır.

### İlk yükleme bonusu {#first-top-up-bonus}

Hesap ve workspace daha önce hiç yükleme yapmadığında, **Current offers** ilk yükleme bonusunu gösterir. Sayfa,
bonus yüzdesini ve üst sınırını belirtir. Her hesap ve her workspace için bir bonus uygulanır ve iade işlemleri bonusu
orantılı olarak geri alır. Bonus, **Credit transactions** içinde ayrı bir satır olarak görünür.

## Otomatik yükleme {#auto-top-up}

**Auto Top-up**, bakiye bir eşik değerin altına düştüğünde kayıtlı bir kartla bakiyeyi yeniler. Şu anda yalnızca Stripe
desteklenir ve yalnızca workspace sahipleri ile yöneticileri bunu yönetebilir.

1. **Payment cards** altında **Add Card** seçin ve Stripe’ta bir kart kaydedin.
2. **Turn on auto top-up** seçin, ardından **When balance goes below**, **Top-up amount**, isteğe bağlı bir **Monthly limit** ve kartı ayarlayın.
3. **I authorize these automatic charges** seçeneğini işaretleyin ve onaylayın.

Aylık limite ulaşıldığında, auto top-up takvim ayının geri kalanı için (UTC) durur. Otomatik ücretler
**Credit transactions** içinde `Auto top-up · Stripe` kanalıyla görünür.

## Kupon kullan {#redeem-a-coupon}

**Redeem a coupon** altında **Coupon code** girin, ardından **Redeem credit** seçin. Kupon yalnızca etkin
workspace için geçerlidir; bu nedenle önce seçili kuruluşu doğrulayın.

## Harcama kontrolleri {#spending-controls}

| Kontrol | Kapsam | Davranış |
|---------|--------|----------|
| Organization funding boundary | Tüm kuruluş | Kullanılabilir bakiye artı yapılandırılmış kredi limiti; fonlanmamış bir istek HTTP 402 döndürebilir |
| Key spending limit | API anahtarı başına | Kuruluş bakiyesiyle sınırlı, isteğe bağlı anahtar başı üst sınır |
| Auto top-up monthly limit | Tüm kuruluş | Her takvim ayı için (UTC) otomatik ücretleri sınırlar |

API anahtarı başına harcama limiti ayarlamak için [API Keys](/getting-started/api-keys) bölümüne bakın.

## Etkinlikler ve Analiz {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) iki sekmeye sahiptir:

- **Request History**, API anahtarı, model, durum, gecikme ve maliyet ile tek tek istekleri listeler.
- **Usage**, 7 veya 30 gün boyunca istekleri ve maliyeti, **Model APIs by Archived Spend** ve **Billing Records** bölümlerini gösterir. Her iki tabloda da **Export CSV** bulunur. billing-records dışa aktarma işlemi, günlük ücretsiz kotayla karşılanan çağrıları işaretleyen bir **Free Quota** sütunu içerir.

[Developer → Analysis](https://www.sandbase.ai/console/analytics), son 7 veya 30 tamamlanmış UTC günü için **Overview**, **Cost analysis** ve
**Health diagnostics** bölümlerini ekler.

Genel fiyatlandırma ve görev maliyeti sözleşmeleri için [Pricing and Usage](/guides/billing) ve
[Get Task Cost](/api-reference/tasks/cost) bölümlerine bakın.
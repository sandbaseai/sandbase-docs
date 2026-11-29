---
i18nSource: a10fbae3778d48b2
title: बिलिंग और क्रेडिट
description: SandBase संगठन बैलेंस देखें, Stripe या Airwallex से क्रेडिट खरीदें, ऑटो टॉप-अप सेट करें, कूपन रिडीम करें, और API-key खर्च नियंत्रण समझें।
---

# बिलिंग और क्रेडिट {#billing-and-credits}

यह पृष्ठ [SandBase Console](https://www.sandbase.ai/console) में बिलिंग प्रबंधन को कवर करता है। दरों और लागत अनुकूलन के लिए, [Pricing](/guides/billing) देखें।

SandBase समर्थित workloads का बिल संगठन balance से करता है। वर्तमान prices, offers, payment providers,
minimum top-up amounts, और regional availability Console में दिखाए जाते हैं और इस
guide से स्वतंत्र रूप से बदल सकते हैं।

## Balance {#balance}

[Developer → Billing](https://www.sandbase.ai/console/billing) खोलें। **Credits** पृष्ठ सक्रिय संगठन के ये दिखाता है:

| Item | इसका क्या मतलब है |
|------|---------------|
| **Available balance** | Models और APIs में उपयोग के लिए तैयार |
| **Credit limit** | Workspace spending allowance |
| **Current level** | Account tier, जो इसकी [concurrency](/guides/concurrency-limits) और प्रति-मिनट [rate limits](/guides/rate-limiting) निर्धारित करता है |

वही balance Console Dashboard के **Balance** कार्ड में और साइट header में भी दिखाई देता है जब आप signed in होते हैं।
Promotions और checkout terms के लिए Console को source of truth मानें; इसके internal network
requests को automate न करें।

## Buy credits {#buy-credits}

1. [Billing](https://www.sandbase.ai/console/billing) खोलें और पुष्टि करें कि **Credits go to** में वही workspace दिख रहा है जिसे आप fund करना चाहते हैं।
2. **Buy credits** के अंतर्गत, एक preset amount चुनें या USD में **Custom amount** दर्ज करें। minimum top-up पृष्ठ पर दिखाया गया है।
3. यदि एक से अधिक **Payment provider** उपलब्ध हों, तो **Stripe** (global cards and wallets) या **Airwallex** (cards and local payment methods) चुनें।
4. preview में **Pay**, **Bonus**, और **Receive** की समीक्षा करें, फिर **Continue with Stripe** (या आपने जो provider चुना है) चुनें और hosted checkout पूरा करें।
5. cost-sensitive workload शुरू करने से पहले **Credit transactions** के अंतर्गत updated balance की पुष्टि करें।

SandBase कभी भी card details store नहीं करता; provider payment page host करता है।

### First top-up bonus {#first-top-up-bonus}

जब account और workspace ने कभी top up नहीं किया हो, तो **Current offers** first top-up bonus दिखाता है। पृष्ठ bonus percentage और उसकी cap बताता है। एक bonus प्रति account और प्रति workspace लागू होता है, और refunds bonus को proportionally reclaim करते हैं। bonus **Credit transactions** में अपनी अलग row के रूप में दिखाई देता है।

## Auto top-up {#auto-top-up}

**Auto Top-up** saved card का उपयोग करके balance को तब refill करता है जब यह एक threshold से नीचे चला जाता है। यह वर्तमान में केवल Stripe
को support करता है, और केवल workspace owners और admins इसे manage कर सकते हैं।

1. **Payment cards** के अंतर्गत, **Add Card** चुनें और Stripe में card save करें।
2. **Turn on auto top-up** चुनें, फिर **When balance goes below**, **Top-up amount**, एक optional **Monthly limit**, और card सेट करें।
3. **I authorize these automatic charges** चेक करें और confirm करें।

एक बार monthly limit पहुँच जाने पर, auto top-up calendar month (UTC) के बाकी हिस्से के लिए रुक जाता है। Automatic charges
**Credit transactions** में channel `Auto top-up · Stripe` के साथ दिखाई देते हैं।

## Redeem a coupon {#redeem-a-coupon}

**Redeem a coupon** के अंतर्गत **Coupon code** दर्ज करें, फिर **Redeem credit** चुनें। एक coupon केवल active
workspace पर लागू होता है, इसलिए पहले selected organization की पुष्टि करें।

## Spending controls {#spending-controls}

| Control | Scope | Behavior |
|---------|-------|----------|
| Organization funding boundary | Whole org | Available balance plus any configured credit limit; unfunded request can return HTTP 402 |
| Key spending limit | Per API key | Optional per-key cap, bounded by the org balance |
| Auto top-up monthly limit | Whole org | Caps automatic charges per calendar month (UTC) |

per-key spending limit सेट करने के लिए, [API Keys](/getting-started/api-keys) देखें।

## Activities and Analysis {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) में दो tabs हैं:

- **Request History** individual requests को API key, model, status, latency, और cost के साथ सूचीबद्ध करता है।
- **Usage** 7 या 30 दिनों में requests और cost, **Model APIs by Archived Spend**, और **Billing Records** दिखाता है। दोनों tables में **Export CSV** है। billing-records export में एक **Free Quota** column शामिल होता है जो daily free quota द्वारा covered calls को चिह्नित करता है।

[Developer → Analysis](https://www.sandbase.ai/console/analytics) पिछले 7 या 30 complete UTC days के लिए **Overview**, **Cost analysis**, और
**Health diagnostics** जोड़ता है।

public pricing और task-cost contracts के लिए, [Pricing and Usage](/guides/billing) और
[Get Task Cost](/api-reference/tasks/cost) देखें।
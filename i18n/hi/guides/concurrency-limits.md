---
i18nSource: 7ac5e20719822439
title: समवर्तीता सीमाएँ
description: आपका संगठन एक साथ कितने कार्य चला सकता है, आपके खाते के स्तर के साथ यह सीमा कैसे बढ़ती है, और वीडियो सबमिशन पर 429 और 402 को कैसे संभालें।
---

# समवर्ती सीमाएँ {#concurrency-limits}

समवर्ती सीमाएँ नियंत्रित करती हैं कि आपकी संगठन एक ही समय में कितने कार्य प्रगति में रख सकता है। हर संगठन का एक खाता स्तर होता है, और वही उसका समवर्ती सीमा निर्धारित करता है। जब आप सीमा तक पहुँच जाते हैं, तो नीचे दिए गए जाँचे गए एंडपॉइंट्स पर नई सबमिशन `429` के साथ अस्वीकार कर दी जाती हैं, जब तक कि आपके चल रहे कार्यों में से कोई एक पूरा न हो जाए। इन्हें कतार में नहीं रखा जाता।

यह सीमा पूरे संगठन पर लागू होती है, सभी API keys के across। कौन-सी सबमिशन जाँची जाती हैं, यह एंडपॉइंट पर निर्भर करता है:

- `POST /v1/run` और `/v1/api/{vendor}/...` के माध्यम से Platform API कॉल्स Bronze और Silver पर हर model type के लिए जाँची जाती हैं, जिसमें image, audio, LLM, और data API operations शामिल हैं। Gold और Platinum पर केवल video tasks गिने जाते हैं।
- अन्य एंडपॉइंट्स, जैसे Chat Completions, Responses, Messages, OpenAI Images, और protocol-compatible Gemini तथा Volcengine एंडपॉइंट्स, केवल video submissions जाँचते हैं।

## यह कैसे काम करता है {#how-it-works}

जब आप कोई जाँचा गया task सबमिट करते हैं, SandBase उन tasks की गिनती करता है जो आपकी organization में वर्तमान में प्रगति में हैं, यानी `pending` या `running` state में हैं। यदि वह गिनती पहले से ही आपकी सीमा पर है, तो सबमिशन तुरंत `429` के साथ अस्वीकार कर दी जाती है। कोई task नहीं बनाया जाता और कुछ भी charge नहीं किया जाता।

Bronze और Silver पर गिनती आपकी organization के हर in-progress request को कवर करती है, केवल video को नहीं। यदि आप कोई जाँचा गया task सबमिट करते समय एक streaming chat completion अभी भी खुला है, तो वह एक slot उपयोग करता है। यदि वही organization लंबे streaming chats और video jobs दोनों चलाती है, तो capacity की योजना बनाते समय उन सभी को ध्यान में रखें। Gold और Platinum पर केवल in-progress video tasks गिने जाते हैं।

जैसे ही कोई task final state (`completed`, `failed`, या `timeout`) तक पहुँचता है, एक slot मुक्त हो जाता है। आपकी ओर से कुछ भी release करने की आवश्यकता नहीं है। क्योंकि slots tasks के समाप्त होने पर मुक्त होते हैं, न कि timer पर, यह `429` per-minute [rate limit](/guides/rate-limiting) से अलग है। एक निश्चित interval तक प्रतीक्षा करने से slot मिलने की गारंटी नहीं होती। इसके बजाय अपने किसी task के पूरा होने की प्रतीक्षा करें।

## डिफ़ॉल्ट सीमाएँ {#default-limits}

हर नई organization **Bronze** से शुरू होती है, जिसकी समवर्ती सीमा 2 tasks की होती है। आपका level एक सफल top-up की राशि के आधार पर स्वतः बढ़ता है।

| स्तर | एकल top-up | समवर्तीता |
|-------|---------------|-------------|
| Bronze | Default | 2 tasks |
| Silver | $10 या अधिक | 10 tasks |
| Gold | $100 या अधिक | 20 videos |
| Platinum | $500 या अधिक | 100 videos |
| Diamond | बिक्री से संपर्क करें | Custom |

- **एकल top-up, संचयी कुल नहीं।** दो $60 top-up आपको Silver पर ही रखते हैं। एक $100 top-up आपको Gold पर ले जाता है।
- **केवल upgrades।** बाद में किया गया छोटा top-up कभी आपका level कम नहीं करता।
- **केवल paid top-ups।** Promotional credits, sign-up credits, और coupons आपका level नहीं बदलते।
- **तुरंत प्रभावी।** भुगतान सफल होते ही नई सीमाएँ आपकी अगली request पर लागू हो जाती हैं।
- **Gold और Platinum केवल videos गिनते हैं।** अन्य चल रहे tasks उनके slots का उपयोग नहीं करते। LLM और image requests के लिए per-minute सीमाएँ [Rate limits](/guides/rate-limiting#default-limits-by-account-level) में सूचीबद्ध हैं।

## अपनी सीमा बढ़ाना {#increasing-your-limit}

अपनी सीमा बढ़ाने का सबसे सीधा तरीका एक ऐसा single top-up है जो ऊपर दी गई तालिका में अगले threshold तक पहुँच जाए।

100 से अधिक concurrent videos, या monthly credit line के लिए, **Diamond** level के बारे में [contact sales](https://www.sandbase.ai/contact-sales) से संपर्क करें या [contact@sandbase.ai](mailto:contact@sandbase.ai) पर ईमेल करें। Diamond सीमाएँ आपके workload के लिए SandBase sales के साथ तय की जाती हैं। यह level SandBase team द्वारा सेट किया जाता है और top-ups से कभी नहीं बदला जाता।

## video submissions पर credit check {#credit-check-on-video-submissions}

Concurrency check के साथ-साथ, SandBase हर video task को स्वीकार करने से पहले उसकी लागत का अनुमान लगाता है। यदि अनुमान आपकी उपलब्ध credit (balance plus कोई credit line) से अधिक है, तो सबमिशन `402` के साथ अस्वीकार कर दी जाती है। कोई task नहीं बनाया जाता और कुछ भी charge नहीं किया जाता।

- हर submission की जाँच आपकी वर्तमान balance के विरुद्ध की जाती है। जो tasks अभी भी चल रहे हैं, उन पर अभी charge नहीं हुआ होता, इसलिए जब आप एक साथ कई videos सबमिट करें तो कुछ headroom रखें।
- यदि किसी model की कीमत ऐसे output पर निर्भर करती है जो केवल उसके चलने के बाद मौजूद होता है, तो लागत का अनुमान पहले से नहीं लगाया जा सकता। सबमिशन स्वीकार कर ली जाती है और task पूरा होने पर सामान्य रूप से billed की जाती है।

## concurrency errors को संभालना {#handling-concurrency-errors}

### 429: concurrency limit reached {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

कोई `Retry-After` header नहीं भेजा जाता। सीमा पहले से ज्ञात होती है, इसलिए सबसे विश्वसनीय तरीका है इसे कभी पार न करना। client side पर अपने in-flight video tasks की संख्या सीमित रखें, और अगला task तभी सबमिट करें जब पिछला task पूरा हो जाए:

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

यदि आपको फिर भी `429` मिलता है, उदाहरण के लिए क्योंकि उसी organization में कोई अन्य service भी सबमिट कर रही है, तो back off करें और retry करें। exponential backoff with jitter का उपयोग करें, और tight loop में retry करने के बजाय सीमित संख्या में प्रयासों के बाद छोड़ दें।

### 402: इस video के लिए पर्याप्त credit नहीं {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Retry न करें। Top up करें, या कम लागत वाला छोटा duration या कम resolution चुनें।

### संगत APIs {#compatible-apis}

Protocol-compatible endpoints ये errors अपने native format में लौटाते हैं। उदाहरण के लिए, Volcengine-compatible `/api/v3/contents/generations/tasks` endpoint `429` के लिए `RateLimitExceeded` और `402` के लिए `AccountOverdueError` लौटाता है।

## संबंधित {#related}

- [Rate limits](/guides/rate-limiting): प्रति-मिनट request सीमाएँ
- [Pricing](/guides/billing): credits और top-ups
- [Errors](/api-reference/errors): सभी error codes
---
i18nSource: eadadb3edba4094d
title: एआई-पठनीय दस्तावेज़ीकरण
description: SandBase API को खोजने और उपयोग करने के लिए एक AI Agent को जो कुछ भी चाहिए — एक-पृष्ठ सारांश।
---

# AI-अनुकूल API अवलोकन {#ai-friendly-api-overview}

::: info Session contract
एक Session (`ses_*`) एक सहेजे गए Agent संस्करण को चलाता है; इसे सीधे `POST /v1/agents/sessions` के साथ बनाएं। रनटाइम इंस्टेंस आंतरिक रहते हैं और कभी वापस नहीं किए जाते।
:::

> मनुष्यों और AI agents दोनों के लिए एक संक्षिप्त संदर्भ। LLM ingestion के लिए अनुकूलित plain-text संस्करणों के लिए, [`llms.txt`](https://www.sandbase.ai/docs/llms.txt) देखें।

## SandBase क्या है? {#what-is-sandbase}

SandBase एक AI agent infrastructure platform है। एक API key भाषा, image, video, audio, search, और data के साथ-साथ Agent workflows में सक्षम Models और APIs तक पहुंच सकती है। निश्चित संख्या पर निर्भर रहने के बजाय वर्तमान catalog खोजें।

## API Base URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Authentication {#authentication}

सभी requests के लिए एक Bearer token आवश्यक है:

```
Authorization: Bearer sk-YOUR_KEY
```

अपनी key [Developer → API Keys](https://www.sandbase.ai/console/keys) पर प्राप्त करें।

## त्वरित उदाहरण {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## Core APIs {#core-apis}

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI-compatible chat; वैकल्पिक capabilities चयनित model पर निर्भर करती हैं |
| `POST` | `/v1/messages` | Anthropic-compatible messages API |
| `POST` | `/v1/run` | अपने model-specific schema का उपयोग करके model generation सबमिट करें |
| `GET` | `/v1/run/{id}` | async generation status poll करें और results प्राप्त करें |
| `GET` | `/v1/models` | सक्षम logical models की सूची; डिफ़ॉल्ट रूप से LLM type |
| `GET` | `/v1/models/{id_or_name}` | model details, schema, capabilities, और pricing प्राप्त करें |
| `GET` | `/v1/tasks/{task_id}/cost` | task cost और usage प्राप्त करें |

## Additional API Groups {#additional-api-groups}

Core generation APIs के अलावा, SandBase Agent lifecycle management के लिए APIs प्रदान करता है। सामान्य workflows के लिए [AI API Guide](./full) और पूर्ण contract के लिए [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) देखें।

| Group | Key routes | Purpose |
|-------|------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | सहेजे गए Agent definitions बनाएं और उनका version बनाएं |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | एक Agent चलाएं, input भेजें, और live events stream करें |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | versioned instruction bundles जिन्हें Agents mount करते हैं |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Remote HTTPS MCP tools और उनके write-only Bearer tokens |

Agents platform resources `Authorization: Bearer` या `X-API-Key` स्वीकार करते हैं और failure पर `{"error":{"type","code","param","message"}}` लौटाते हैं।

## Pricing Model {#pricing-model}

Pay per use. Pricing model-specific है और इस page से स्वतंत्र रूप से बदल सकती है:

- **Model pricing**: चयनित model का current formula और units `model_card` से पढ़ें
- **Token pricing**: जब उस model द्वारा घोषित हो, तो input, output, cache, या reasoning components शामिल कर सकती है
- **Media and other operations**: per-request, duration, resolution, या अन्य model-specific units का उपयोग कर सकती है
- **Data APIs** (search, social, scraping, e-commerce, finance): प्रत्येक organization को UTC day के अनुसार 100 free calls मिलती हैं, जो सभी eligible data APIs में साझा होती हैं; उसके बाद calls per call बिल की जाती हैं, blocked नहीं होतीं। MCP में, eligible tools `sandbase_inspect` में `pricing.free_quota` दिखाते हैं, और `sandbase_account` `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`) लौटाता है। [Daily free API calls](/guides/billing#daily-free-api-calls) देखें।

`GET /v1/models` के साथ वर्तमान model ID खोजें, फिर request भेजने से पहले `GET /v1/models/{id_or_name}` का निरीक्षण करें। यह न मानें कि pricing या cache discounts providers के बीच साझा हैं।

जब कोई operation task ID लौटाती है, तो उसकी recorded cost का निरीक्षण करें:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Rate Limits {#rate-limits}

LLM, image, और free-model requests के लिए per-minute limits, और concurrency limit, organization के account level पर निर्भर करते हैं और उसके सभी API keys द्वारा साझा किए जाते हैं। [Rate limits](/guides/rate-limiting#default-limits-by-account-level) देखें। `429` response में quota या `Retry-After` headers शामिल नहीं होते; jitter के साथ bounded exponential backoff का उपयोग करें। [Error Guide](./errors) देखें।

---

## आगे पढ़ें {#further-reading}

- [AI API Guide](./full) — core workflows, request/response shapes, और curl examples
- [Models & Pricing](./models) — live model discovery, pricing, और capability guidance
- [Error Guide](./errors) — documented response shapes, HTTP handling, और retry safety
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — machine-readable OpenAPI 3.1

## Plain-Text Versions (for AI agents) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | संक्षिप्त सारांश (~60 lines) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | विस्तारित AI-उन्मुख API guide |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | OpenAPI 3.1 machine-readable spec |
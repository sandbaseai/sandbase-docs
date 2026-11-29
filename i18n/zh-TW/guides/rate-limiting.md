---
i18nSource: db83eea22d1dbfa8
title: 速率限制
description: 以有界重試、抖動、佇列與具備冪等性感知的請求處理，安全地處理 SandBase API 速率限制。
---

# 速率限制 {#rate-limits}

您的組織依其 [帳戶等級](/guides/concurrency-limits#default-limits) 設有每分鐘請求數限制。
這些限制由組織內每個 API 金鑰 共享，並以一分鐘滑動視窗計算。上游模型
供應商也可能回傳其自己的 `429 Too Many Requests` 回應。

## 依帳戶等級的預設限制 {#default-limits-by-account-level}

您的等級由您單次最大付費加值金額決定，如 [Concurrency limits](/guides/concurrency-limits#default-limits) 所述。

| 等級 | 單次加值 | LLM requests / min | Image requests / min | Free models / min |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | 預設 | 120 | 20 | 30 |
| Silver | $10 或以上 | 600 | 60 | 60 |
| Gold | $100 或以上 | 2,000 | 300 | 200 |
| Platinum | $500 或以上 | 5,000 | 1,000 | 500 |
| Diamond | 聯絡銷售 | 自訂 | 自訂 | 自訂 |

- **LLM requests** 會計入 `POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages`，以及 Gemini 的 `generateContent` 和 `streamGenerateContent` 端點，包括透過 Gemini `generateContent` 呼叫的 image models。
- **Image requests** 會計入透過 `POST /v1/run`、`POST /v1/chat/completions` 提交的 image models，以及 OpenAI Images 端點（`/v1/images/generations`、`/v1/images/edits`）。透過 Chat Completions 呼叫的 image model 會同時計入 LLM 與 image 限制。透過 Gemini `generateContent` 呼叫的 image models 只會計入 LLM 限制。
- **Free models** 是指 ID 以 `:free` 結尾的模型，例如 `deepseek/deepseek-v4.1-flash:free`。它們會與 LLM 限制分開計算，兩者都適用。相同 ID 去掉 `:free` 的付費模型沒有 free-model 限制。
- **Diamond** 限制會依您的工作負載與 SandBase 銷售團隊設定。[聯絡銷售](https://www.sandbase.ai/contact-sales) 以取得高於 Platinum 限制的方案。
- SandBase 為您的組織設定的限制會取代預設 LLM 限制，無論更高或更低。它也適用於 `POST /v1/run`、`POST /v1/upload`、`POST /v1beta/interactions`，以及 Volcengine 和 Tripo 相容的 task endpoints，這些端點沒有預設 LLM 限制。組織內每個 API 金鑰 都會計入同一組限制，因此建立更多 key 不會提高限制。
- 如果您的工作負載需要更高的限制，請聯絡 SandBase support，並提供組織、application、預期穩定速率與預期突發速率。
- `GET /v1/run/{id}` 之類的 polling endpoints 不會計入。

## 處理 429 回應 {#handle-a-429-response}

平台產生的 `/v1/*` rate-limit 回應使用固定的錯誤本文：

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Image 和 free-model 限制會回傳以 `Image rate limit reached` 或
`Free model rate limit reached` 開頭的訊息，並標示限制名稱、提高該限制的加值金額，以及（對 free models 而言）要切換到的付費模型。與協定相容的端點會在其自己的錯誤封裝中回傳相同的 `429`，
例如 Anthropic 或 Google 的錯誤格式。來自供應商的回應可能會使用相容端點的錯誤
格式，並可能包含供應商的 rate-limit headers。

`Retry-After` 與剩餘配額 headers 不保證一定會提供。如果有 `Retry-After`，請遵循它。否則，請使用
帶有 jitter 的 exponential backoff，並設定最大嘗試次數。

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

OpenAI SDK 也支援透過 `max_retries` 進行內建重試。請有意識地選擇 SDK retries 或應用程式的 retry
迴圈，避免多層重試相乘。

## 只重試安全的操作 {#retry-only-safe-operations}

重複的 inference request 可能會產生第二次生成並產生額外費用。只有在您的
應用程式接受重新生成時才重試。除非操作文件說明具有 idempotency，或您的應用程式能證明第一次嘗試未成功，否則不要自動重試會變更狀態的請求。

對於 streaming requests，`429` 通常會在串流開始前到達。一旦已有 bytes 傳回，請將中斷視為一次被中斷的生成，而不是假設為 rate-limit 錯誤。請依您的產品需求保留或捨棄部分輸出；重新開始會建立新的生成。

## 控制吞吐量 {#control-throughput}

- 限制 concurrency，而不是一次釋放無上限的批次。
- 將突發工作排入佇列，並平滑送出速率。
- 避免重複請求，並在隱私與新鮮度需求允許時快取可重用的結果。
- 使用不同的 key 來區分擁有權、支出控制與撤銷，而不是用來繞過平台限制。
- 記錄 endpoint、model、HTTP status，以及已清理的錯誤本文，以便疑難排解。
- 當工作負載需要高於其帳戶等級所提供的限制時，請聯絡 SandBase support。

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

concurrency 不等於每分鐘請求數。請根據觀察到的 latency 與您的帳戶等級
限制同時調整兩者。

::: info 每日免費 API 呼叫
組織每天每個 UTC 日可享有的 100 次免費 data API calls 是一項計費額度，不是 rate limit。超過後的呼叫會按次計費，而不是被拒絕。請參閱 [Daily free API calls](/guides/billing#daily-free-api-calls)。
:::

::: tip Concurrency
Task submissions 也會受到您的組織在同一時間可執行的 task 數量限制，並依其帳戶等級而定：
Bronze 和 Silver 的 `POST /v1/run` 與 `/v1/api/*` 上的每種 model type，以及所有端點上的 video tasks。
該 `429` 會顯示 `organization concurrency limit exceeded`，並在執行中的 task 完成時解除，而不是依計時器解除。請參閱
[Concurrency limits](/guides/concurrency-limits)。
:::

## 相關指南 {#related-guidance}

- [錯誤處理](/guides/error-handling)
- [串流](/guides/streaming)
- [API 錯誤參考](/api-reference/errors)
- [API 金鑰](/getting-started/api-keys)
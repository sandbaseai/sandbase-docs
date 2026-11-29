---
i18nSource: 7ac5e20719822439
title: 並發限制
description: 您的組織一次可執行多少個任務、限制如何隨帳戶等級擴展，以及如何處理影片提交時的 429 和 402。
---

# 併發限制 {#concurrency-limits}

併發限制控制您的組織同時可以進行中的任務數量。每個組織都有一個帳戶等級，而該等級會設定其併發限制。當您達到上限時，下方受檢查的端點上的新提交會回傳 `429`，直到您其中一個執行中的任務完成為止。這些任務不會排隊。

此限制適用於整個組織，涵蓋所有 API 金鑰。哪些提交會被檢查，取決於端點：

- `POST /v1/run` 與透過 `/v1/api/{vendor}/...` 的 Platform API 呼叫，會在 Bronze 和 Silver 檢查所有模型類型，包括 image、audio、LLM 和 data API 操作。在 Gold 和 Platinum 則只計入 video 任務。
- 其他端點，例如 Chat Completions、Responses、Messages、OpenAI Images，以及與協定相容的 Gemini 和 Volcengine 端點，只會檢查 video 提交。

## 運作方式 {#how-it-works}

當您提交一個受檢查的任務時，SandBase 會計算您組織目前進行中的任務數量，也就是處於 `pending` 或 `running` 狀態的任務。如果該數量已達上限，提交會立即以 `429` 被拒絕。不會建立任何任務，也不會收費。

在 Bronze 和 Silver，計數涵蓋您組織中所有進行中的請求，不只是 video。當您提交一個受檢查的任務時，如果仍開啟著一個串流中的 chat completion，它會佔用一個名額。如果同一個組織同時執行長時間串流聊天與 video 工作，規劃容量時要把它們全部算進去。在 Gold 和 Platinum，只有進行中的 video 任務會被計入。

當任務達到最終狀態（`completed`、`failed` 或 `timeout`）時，名額就會立刻釋放。您這邊不需要做任何釋放動作。由於名額是在任務完成時釋放，而不是依照計時器，因此這個 `429` 與每分鐘的 [rate limit](/guides/rate-limiting) 不同。等待固定時間間隔並不能保證有名額。請改為等待您自己的某個任務完成。

## 預設限制 {#default-limits}

每個新組織都從 **Bronze** 開始，併發任務上限為 2。您的等級會根據單次成功加值的金額自動提升。

| 等級 | 單次加值 | 併發數 |
|-------|---------------|-------------|
| Bronze | 預設 | 2 tasks |
| Silver | $10 或以上 | 10 tasks |
| Gold | $100 或以上 | 20 videos |
| Platinum | $500 或以上 | 100 videos |
| Diamond | 聯絡銷售 | 自訂 |

- **單次加值，不是累計總額。** 兩次 $60 的加值仍會讓您維持在 Silver。一次 $100 的加值會讓您升到 Gold。
- **只會升級。** 之後較小的加值不會降低您的等級。
- **僅計入付費加值。** 推廣點數、註冊點數與優惠券不會改變您的等級。
- **立即生效。** 一旦付款成功，新限制就會套用到您的下一個請求。
- **Gold 和 Platinum 只計算 videos。** 其他進行中的任務不會使用它們的名額。LLM 和 image 請求的每分鐘限制列在 [Rate limits](/guides/rate-limiting#default-limits-by-account-level)。

## 提高您的限制 {#increasing-your-limit}

最直接提高限制的方法，是一次加值達到上表中的下一個門檻。

若您需要超過 100 個同時進行的 videos，或需要每月信用額度，請[聯絡銷售](https://www.sandbase.ai/contact-sales)或寄信到 [contact@sandbase.ai](mailto:contact@sandbase.ai) 詢問 **Diamond** 等級。Diamond 限制會依您的工作負載與 SandBase 銷售團隊協議決定。該等級由 SandBase 團隊設定，且永遠不會因加值而變更。

## video 提交的信用檢查 {#credit-check-on-video-submissions}

除了併發檢查之外，SandBase 在接受每個 video 任務之前也會先估算其成本。如果估算金額超過您可用的信用額度（餘額加上任何信用額度），提交會以 `402` 被拒絕。不會建立任何任務，也不會收費。

- 每次提交都會依據您目前的餘額進行檢查。仍在執行中的任務尚未被收費，因此當您一次提交多個 videos 時，請保留一些餘裕。
- 如果某個模型的價格取決於執行後才會存在的輸出內容，就無法在事前估算成本。提交會被接受，並在任務完成時正常計費。

## 處理併發錯誤 {#handling-concurrency-errors}

### 429: 已達併發限制 {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

不會送出 `Retry-After` header。限制是事先已知的，因此最可靠的做法就是不要超過它。在 client 端限制您同時進行中的 video 任務數量，並且只在前一個任務完成後再提交下一個：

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

如果您仍然收到 `429`，例如因為同一組織中的另一個服務也在提交，請退避後重試。請使用帶有 jitter 的 exponential backoff，並在達到有限次嘗試後停止，而不是在緊密迴圈中持續重試。

### 402: 此 video 的信用額度不足 {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

不要重試。請加值，或選擇較短的 duration 或較低的 resolution，以降低成本。

### 相容 API {#compatible-apis}

與協定相容的端點會以其原生格式回傳這些錯誤。例如，與 Volcengine 相容的 `/api/v3/contents/generations/tasks` 端點會在 `429` 時回傳 `RateLimitExceeded`，在 `402` 時回傳 `AccountOverdueError`。

## 相關內容 {#related}

- [Rate limits](/guides/rate-limiting)：每分鐘請求限制
- [Pricing](/guides/billing)：點數與加值
- [Errors](/api-reference/errors)：所有錯誤代碼
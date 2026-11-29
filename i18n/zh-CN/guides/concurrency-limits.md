---
i18nSource: 7ac5e20719822439
title: 并发限制
description: 你的组织可同时运行的任务数量、限制如何随账户等级扩展，以及如何处理视频提交中的 429 和 402。
---

# 并发限制 {#concurrency-limits}

并发限制控制你的组织可以同时进行多少个任务。每个组织都有一个账户等级，而该等级决定其并发限制。当你达到限制时，下面所检查的端点上的新提交会返回 `429`，直到你正在运行的某个任务完成。它们不会排队。

该限制适用于整个组织，跨所有 API 密钥。哪些提交会被检查取决于端点：

- `POST /v1/run` 和通过 `/v1/api/{vendor}/...` 的 Platform API 调用会在 Bronze 和 Silver 下检查所有模型类型，包括图像、音频、LLM 和 data API 操作。在 Gold 和 Platinum 下只统计视频任务。
- 其他端点，例如 Chat Completions、Responses、Messages、OpenAI Images，以及与协议兼容的 Gemini 和 Volcengine 端点，只检查视频提交。

## 工作原理 {#how-it-works}

当你提交一个会被检查的任务时，SandBase 会统计你组织当前正在进行中的任务，也就是处于 `pending` 或 `running` 状态的任务。如果该数量已经达到你的限制，提交会立即被 `429` 拒绝。不会创建任务，也不会产生任何费用。

在 Bronze 和 Silver 下，统计范围包括你组织中所有进行中的请求，而不只是视频。一个在你提交会被检查的任务时仍然保持打开状态的流式 chat completion 会占用一个名额。如果同一组织同时运行长时间的流式聊天和视频作业，在规划容量时要把它们全部算上。在 Gold 和 Platinum 下，只统计进行中的视频任务。

一旦任务进入最终状态（`completed`、`failed` 或 `timeout`），名额就会立即释放。你这边不需要执行任何释放操作。由于名额是在任务完成时释放，而不是按计时器释放，所以这个 `429` 与按分钟的 [rate limit](/guides/rate-limiting) 不同。等待固定时间并不能保证有空位。应等待你自己的某个任务完成。

## 默认限制 {#default-limits}

每个新组织都会从 **Bronze** 开始，并拥有 2 个并发任务的限制。你的等级会根据单次成功充值的金额自动提升。

| 等级 | 单次充值 | 并发数 |
|-------|---------------|-------------|
| Bronze | 默认 | 2 个任务 |
| Silver | $10 或以上 | 10 个任务 |
| Gold | $100 或以上 | 20 个视频 |
| Platinum | $500 或以上 | 100 个视频 |
| Diamond | 联系销售 | 自定义 |

- **按单次充值计算，不是累计总额。** 两次 $60 的充值仍然保持 Silver。一次 $100 的充值会将你提升到 Gold。
- **只会升级。** 之后更小金额的充值不会降低你的等级。
- **仅计算付费充值。** 促销额度、注册赠送额度和优惠券不会改变你的等级。
- **立即生效。** 一旦付款成功，新限制会应用于你的下一次请求。
- **Gold 和 Platinum 只统计视频。** 其他正在运行的任务不会占用它们的名额。LLM 和图像请求的按分钟限制列在 [Rate limits](/guides/rate-limiting#default-limits-by-account-level) 中。

## 提高你的限制 {#increasing-your-limit}

提高限制最直接的方法是进行一次单笔充值，使其达到上表中的下一个门槛。

如果你需要超过 100 个并发视频，或者需要月度信用额度，请 [联系销售](https://www.sandbase.ai/contact-sales) 或发送邮件至 [contact@sandbase.ai](mailto:contact@sandbase.ai) 了解 **Diamond** 等级。Diamond 限制由 SandBase 销售团队根据你的工作负载协商确定。该等级由 SandBase 团队设置，不会因充值而改变。

## 视频提交的信用检查 {#credit-check-on-video-submissions}

除了并发检查之外，SandBase 还会在接受每个视频任务之前估算其成本。如果估算金额超过你可用的信用额度（余额加上任何信用额度），提交会返回 `402`。不会创建任务，也不会产生任何费用。

- 每次提交都会根据你当前余额进行检查。仍在运行的任务尚未计费，因此一次提交多个视频时要预留余量。
- 如果某个模型的价格取决于运行后才存在的输出，则无法提前估算成本。该提交会被接受，并在任务完成时按正常方式计费。

## 处理并发错误 {#handling-concurrency-errors}

### 429: 达到并发限制 {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

不会发送 `Retry-After` header。限制是预先已知的，因此最可靠的方法就是不要超过它。在客户端限制你同时进行中的视频任务数量，并且只有在前一个任务完成后才提交下一个：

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

如果你仍然收到 `429`，例如因为同一组织中的另一个服务也在提交任务，请退避并重试。使用带抖动的指数退避，并在有限次数后放弃，而不是在紧密循环中持续重试。

### 402: 该视频的信用额度不足 {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

不要重试。请充值，或者选择更短的时长或更低的分辨率以降低费用。

### 兼容 API {#compatible-apis}

与协议兼容的端点会以其原生格式返回这些错误。例如，与 Volcengine 兼容的 `/api/v3/contents/generations/tasks` 端点会在 `429` 时返回 `RateLimitExceeded`，在 `402` 时返回 `AccountOverdueError`。

## 相关内容 {#related}

- [Rate limits](/guides/rate-limiting)：每分钟请求限制
- [Pricing](/guides/billing)：信用额度和充值
- [Errors](/api-reference/errors)：所有错误代码
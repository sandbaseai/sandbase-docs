---
i18nSource: db83eea22d1dbfa8
title: 速率限制
description: 通过有界重试、抖动、队列和幂等感知的请求处理，安全地处理 SandBase API 速率限制。
---

# 速率限制 {#rate-limits}

你的组织根据其[账户级别](/guides/concurrency-limits#default-limits)设置了每分钟请求数限制。
这些限制由组织中的每个 API key 共享，并按一分钟滑动窗口计数。上游模型提供商也可能返回它们自己的 `429 Too Many Requests` 响应。

## 按账户级别划分的默认限制 {#default-limits-by-account-level}

你的级别由你单次最大付费充值决定，如 [Concurrency limits](/guides/concurrency-limits#default-limits) 所述。

| 级别 | 单次充值 | LLM 请求 / 分钟 | 图像请求 / 分钟 | 免费模型 / 分钟 |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | 默认 | 120 | 20 | 30 |
| Silver | $10 或以上 | 600 | 60 | 60 |
| Gold | $100 或以上 | 2,000 | 300 | 200 |
| Platinum | $500 或以上 | 5,000 | 1,000 | 500 |
| Diamond | 联系销售 | 自定义 | 自定义 | 自定义 |

- **LLM 请求** 统计 `POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages`，以及 Gemini 的 `generateContent` 和 `streamGenerateContent` 端点，包括通过 Gemini `generateContent` 调用的图像模型。
- **图像请求** 统计通过 `POST /v1/run`、`POST /v1/chat/completions` 提交的图像模型，以及 OpenAI Images 端点（`/v1/images/generations`、`/v1/images/edits`）。通过 Chat Completions 调用的图像模型同时计入 LLM 限制和图像限制。通过 Gemini `generateContent` 调用的图像模型仅计入 LLM 限制。
- **免费模型** 是指 ID 以 `:free` 结尾的模型，例如 `deepseek/deepseek-v4.1-flash:free`。它们与 LLM 限制分开计数，两者都会生效。去掉 `:free` 后的同 ID 付费模型没有免费模型限制。
- **Diamond** 限制会根据你的工作负载与 SandBase 销售团队设置。[联系销售](https://www.sandbase.ai/contact-sales) 可获取高于 Platinum 限制的配额。
- SandBase 为你的组织设置的限制会替代默认 LLM 限制，无论更高还是更低。它也适用于 `POST /v1/run`、`POST /v1/upload`、`POST /v1beta/interactions`，以及 Volcengine 和 Tripo 兼容的任务端点，这些端点没有默认 LLM 限制。组织中的每个 API key 都计入同一限制，因此创建更多 key 不会提高限制。
- 如果你的工作负载需要更高限制，请联系 SandBase 支持，并提供组织、应用、预期稳定速率和预期突发速率。
- `GET /v1/run/{id}` 等轮询端点不计入限制。

## 处理 429 响应 {#handle-a-429-response}

平台生成的 `/v1/*` 速率限制响应使用固定格式的错误体：

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

图像和免费模型限制会返回以 `Image rate limit reached` 或 `Free model rate limit reached` 开头的消息，并注明限制、可提升该限制的充值，以及（对于免费模型）可切换到的付费模型。协议兼容端点会在其自己的错误封装中返回相同的 `429`，例如 Anthropic 或 Google 的错误格式。来自提供商的响应可能会使用兼容端点的错误格式，并可能包含提供商的速率限制头。

`Retry-After` 和剩余配额头不保证一定存在。如果存在 `Retry-After`，请遵守它。否则，请使用带抖动的指数退避，并设置最大重试次数。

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

OpenAI SDK 也通过 `max_retries` 支持内置重试。请有意识地选择 SDK 重试或应用程序重试循环，避免在多个层级重复重试。

## 仅重试安全操作 {#retry-only-safe-operations}

重复的推理请求可能会生成第二次结果并产生额外费用。只有在你的应用接受重新生成时才重试。除非操作文档说明了幂等性，或者你的应用能够证明第一次尝试未成功，否则不要自动重试会改变状态的请求。

对于流式请求，`429` 通常会在流开始之前到达。一旦字节已经到达，请将断开连接视为一次中断的生成，而不是假定为速率限制错误。根据你的产品需求保留或丢弃部分输出；重新开始会创建新的生成。

## 控制吞吐量 {#control-throughput}

- 限制并发，而不是一次性释放无限批次。
- 将突发工作排队，并平滑发送速率。
- 在隐私和新鲜度要求允许的情况下，避免重复请求并缓存可复用结果。
- 为所有权、支出控制和撤销使用独立的 key，而不是用来绕过平台限制。
- 记录端点、模型、HTTP 状态和已清理的错误体，以便排查问题。
- 当工作负载需要高于账户级别所提供的限制时，请联系 SandBase 支持。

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

并发不等于每分钟请求数。请根据观测到的延迟和你的账户级别限制同时调整两者。

::: info 每日免费 API 调用
组织每天按 UTC 计算的 100 次免费数据 API 调用属于计费额度，而不是速率限制。超过该额度的调用会按次计费，而不是被拒绝。参见 [每日免费 API 调用](/guides/billing#daily-free-api-calls)。
:::

::: tip 并发
任务提交也受限于你的组织在同一时间可运行的任务数量，这取决于账户级别：Bronze 和 Silver 下 `POST /v1/run` 和 `/v1/api/*` 的所有模型类型，以及所有端点上的视频任务。
该 `429` 会显示 `organization concurrency limit exceeded`，并在正在运行的任务完成时解除，而不是按计时器解除。参见 [Concurrency limits](/guides/concurrency-limits)。
:::

## 相关指南 {#related-guidance}

- [错误处理](/guides/error-handling)
- [流式传输](/guides/streaming)
- [API 错误参考](/api-reference/errors)
- [API keys](/getting-started/api-keys)
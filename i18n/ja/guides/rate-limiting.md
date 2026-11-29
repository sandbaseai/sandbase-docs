---
i18nSource: db83eea22d1dbfa8
title: レート制限
description: SandBase API のレート制限を、安全に処理するための、上限付きリトライ、ジッター、キュー、冪等性を考慮したリクエスト処理について説明します。
---

# レート制限 {#rate-limits}

あなたの組織には、[アカウントレベル](/guides/concurrency-limits#default-limits)に基づく requests-per-minute の制限が設定されています。
これらは組織内のすべての API key で共有され、1 分間のスライディングウィンドウで集計されます。上流の model
provider も独自の `429 Too Many Requests` 応答を返すことがあります。

## アカウントレベル別のデフォルト制限 {#default-limits-by-account-level}

あなたのレベルは、[Concurrency limits](/guides/concurrency-limits#default-limits) に記載されているとおり、単一の有料チャージの最大額で決まります。

| レベル | 単一チャージ | LLM requests / min | Image requests / min | Free models / min |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Default | 120 | 20 | 30 |
| Silver | $10 以上 | 600 | 60 | 60 |
| Gold | $100 以上 | 2,000 | 300 | 200 |
| Platinum | $500 以上 | 5,000 | 1,000 | 500 |
| Diamond | 営業に問い合わせ | Custom | Custom | Custom |

- **LLM requests** は `POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages`、および Gemini の `generateContent` と `streamGenerateContent` エンドポイントをカウントします。Gemini の `generateContent` 経由で呼び出された image models も含まれます。
- **Image requests** は、`POST /v1/run`、`POST /v1/chat/completions`、および OpenAI Images エンドポイント（`/v1/images/generations`、`/v1/images/edits`）経由で送信された image models をカウントします。Chat Completions 経由で呼び出された image model は、LLM 制限と image 制限の両方にカウントされます。Gemini の `generateContent` 経由で呼び出された image models は、LLM 制限のみにカウントされます。
- **Free models** は、ID が `:free` で終わる model です。たとえば `deepseek/deepseek-v4.1-flash:free` です。これらは LLM 制限とは別にカウントされ、両方が適用されます。同じ ID から `:free` を除いた有料 model には free-model 制限はありません。
- **Diamond** の制限は、SandBase sales と一緒にワークロードごとに設定されます。Platinum の制限を超える場合は、[営業に問い合わせ](https://www.sandbase.ai/contact-sales)てください。
- SandBase が組織に設定した制限は、デフォルトの LLM 制限を置き換えます。高くなる場合も低くなる場合もあります。また、デフォルトの LLM 制限がない `POST /v1/run`、`POST /v1/upload`、`POST /v1beta/interactions`、および Volcengine と Tripo 互換の task endpoints にも適用されます。組織内のすべての API key が同じ制限にカウントされるため、key を増やしても制限は上がりません。
- ワークロードにより高い制限が必要な場合は、組織、application、想定される steady rate、想定される burst rate を添えて SandBase support に連絡してください。
- `GET /v1/run/{id}` のような polling endpoints はカウントされません。

## 429 応答の扱い {#handle-a-429-response}

Platform が生成する `/v1/*` の rate-limit 応答は、固定の error body を使用します。

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Image と free-model の制限では、`Image rate limit reached` または
`Free model rate limit reached` で始まる message が返され、制限名、それを引き上げる top-up、そして（free models の場合）切り替える先の有料 model が示されます。Protocol-compatible endpoints は、Anthropic や Google の error shape など、自身の error envelope で同じ `429` を返します。
provider 由来の応答では、互換 endpoint の error shape が使われ、provider の rate-limit headers が含まれることがあります。

`Retry-After` と残り quota の headers は保証されません。`Retry-After` がある場合はそれに従ってください。ない場合は、jitter 付きの exponential backoff と最大試行回数を使用してください。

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

OpenAI SDK も `max_retries` による組み込み retry をサポートしています。SDK の retry か application の retry loop のどちらかを意図的に選び、層をまたいで retry が増殖しないようにしてください。

## 安全な操作のみを retry する {#retry-only-safe-operations}

推論 request を繰り返すと、2 回目の生成が作成され、追加の費用が発生する可能性があります。application が再生成を許容する場合にのみ retry してください。operation が idempotency を文書化しているか、最初の試行が成功しなかったことを application が証明できる場合を除き、state-changing request を自動で retry しないでください。

streaming request では、通常 `429` は stream が始まる前に届きます。bytes が届いた後は、rate-limit error とみなすのではなく、disconnect を中断された生成として扱ってください。partial output を保持するか破棄するかは、product requirements に従ってください。最初からやり直すと新しい生成が作成されます。

## スループットを制御する {#control-throughput}

- 無制限に batch を一度に解放するのではなく、concurrency を制限します。
- バーストする work は queue に入れ、送信 rate を平滑化します。
- 重複 request を避け、privacy と freshness の要件が許す場合は再利用可能な結果を cache します。
- ownership、spending controls、revocation のために separate key を使います。platform limits を回避するためではありません。
- troubleshooting のために、endpoint、model、HTTP status、sanitize した error body を記録します。
- ワークロードに account level 以上の制限が必要な場合は、SandBase support に連絡してください。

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

Concurrency は requests per minute と同じではありません。観測された latency と account level の
limits の両方に合わせて調整してください。

::: info 日次無料 API 呼び出し
組織の UTC 1 日あたり 100 回の無料 data API 呼び出しは billing allowance であり、rate limit ではありません。それを超えた呼び出しは拒否されず、呼び出しごとに課金されます。[Daily free API calls](/guides/billing#daily-free-api-calls) を参照してください。
:::

::: tip Concurrency
task submissions も、account level に基づいて組織が同時に実行できる task 数によって制限されます。Bronze と Silver では `POST /v1/run` と `/v1/api/*` のすべての model type、そしてすべての endpoint における video tasks が対象です。
その `429` は `organization concurrency limit exceeded` を示し、タイマーではなく実行中の task が終了したときに解除されます。[Concurrency limits](/guides/concurrency-limits) を参照してください。
:::

## 関連ガイダンス {#related-guidance}

- [Error handling](/guides/error-handling)
- [Streaming](/guides/streaming)
- [API error reference](/api-reference/errors)
- [API keys](/getting-started/api-keys)
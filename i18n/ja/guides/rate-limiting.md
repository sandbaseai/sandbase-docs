---
i18nSource: db83eea22d1dbfa8
title: レート制限
description: 上限付きのリトライ、ジッター、キュー、冪等性を考慮したリクエスト処理によって、SandBase API のレート制限を安全に扱います。
---

# レート制限 {#rate-limits}

組織には、[アカウントレベル](/guides/concurrency-limits#default-limits)に応じた 1 分あたりのリクエスト数の上限が設定されています。
この上限は組織内のすべての API キーで共有され、1 分間のスライディングウィンドウで集計されます。上流のモデル
プロバイダーが独自に `429 Too Many Requests` レスポンスを返すこともあります。

## アカウントレベル別のデフォルトの上限 {#default-limits-by-account-level}

レベルは、[同時実行数の上限](/guides/concurrency-limits#default-limits)で説明しているとおり、1 回の有料チャージの最大額によって決まります。

| レベル | 1 回のチャージ額 | LLM リクエスト / 分 | 画像リクエスト / 分 | 無料モデル / 分 |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | デフォルト | 120 | 20 | 30 |
| Silver | $10 以上 | 600 | 60 | 60 |
| Gold | $100 以上 | 2,000 | 300 | 200 |
| Platinum | $500 以上 | 5,000 | 1,000 | 500 |
| Diamond | 営業に問い合わせ | カスタム | カスタム | カスタム |

- **LLM リクエスト**には、`POST /v1/chat/completions`、`POST /v1/responses`、`POST /v1/messages`、および Gemini の `generateContent` と `streamGenerateContent` エンドポイントがカウントされます。Gemini の `generateContent` 経由で呼び出した画像モデルも含まれます。
- **画像リクエスト**には、`POST /v1/run`、`POST /v1/chat/completions`、および OpenAI Images エンドポイント（`/v1/images/generations`、`/v1/images/edits`）経由で送信した画像モデルがカウントされます。Chat Completions 経由で呼び出した画像モデルは、LLM の上限と画像の上限の両方にカウントされます。Gemini の `generateContent` 経由で呼び出した画像モデルは、LLM の上限にのみカウントされます。
- **無料モデル**は、`deepseek/deepseek-v4.1-flash:free` のように ID が `:free` で終わるモデルです。LLM の上限とは別にカウントされ、両方の上限が適用されます。ID から `:free` を除いた同じ有料モデルには、無料モデルの上限は適用されません。
- **Diamond** の上限は、SandBase の営業担当とワークロードに合わせて設定します。Platinum を超える上限が必要な場合は、[営業にお問い合わせ](https://www.sandbase.ai/contact-sales)ください。
- SandBase が組織に個別に設定した上限は、それがデフォルトより高いか低いかにかかわらず、デフォルトの LLM の上限に置き換わります。この上限は、デフォルトの LLM の上限がない `POST /v1/run`、`POST /v1/upload`、`POST /v1beta/interactions`、および Volcengine と Tripo の互換タスクエンドポイントにも適用されます。組織内のすべての API キーが同じ上限にカウントされるため、キーを増やしても上限は上がりません。
- ワークロードにより高い上限が必要な場合は、組織、アプリケーション、想定する平常時のレートとバースト時のレートを添えて [Discord](https://discord.com/invite/4hXv2f5Q9f) で SandBase サポートにお問い合わせください。
- `GET /v1/run/{id}` などのポーリング用エンドポイントはカウントされません。

## 429 レスポンスを処理する {#handle-a-429-response}

プラットフォームが生成する `/v1/*` のレート制限レスポンスは、フラットなエラーボディを使います。

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

画像と無料モデルの上限では、`Image rate limit reached` または
`Free model rate limit reached` で始まるメッセージが返されます。メッセージには、該当する上限、それを引き上げるチャージ額、（無料モデルの場合は）切り替え先の有料モデルが示されます。プロトコル互換エンドポイントは、Anthropic や Google のエラー形式など、それぞれのエラーエンベロープで同じ `429` を返します。
プロバイダー由来のレスポンスでは、互換エンドポイントのエラー形式が使われ、プロバイダーのレート制限ヘッダーが含まれることがあります。

`Retry-After` や残りクォータのヘッダーが返される保証はありません。`Retry-After` がある場合はそれに従ってください。ない場合は、ジッター付きの指数バックオフを使い、最大試行回数を設けてください。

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

OpenAI SDK は `max_retries` による組み込みのリトライにも対応しています。リトライが層ごとに重なって増えないよう、SDK のリトライとアプリケーションのリトライループのどちらを使うかを意識して選んでください。

## 安全な操作だけをリトライする {#retry-only-safe-operations}

推論リクエストを繰り返すと 2 回目の生成が行われ、追加のコストが発生することがあります。アプリケーションが再生成を許容できる場合にのみリトライしてください。操作の冪等性がドキュメントに記載されているか、最初の試行が成功しなかったことをアプリケーションで確認できる場合を除き、状態を変更するリクエストを自動でリトライしないでください。

ストリーミングリクエストでは、通常 `429` はストリームの開始前に返されます。バイトを受信した後に切断された場合は、レート制限エラーとみなさず、生成が中断されたものとして扱ってください。途中までの出力を保持するか破棄するかは、プロダクトの要件に従って決めてください。最初からやり直すと新しい生成になります。

## スループットを制御する {#control-throughput}

- 上限のないバッチを一度に送り出さず、同時実行数を制限します。
- バースト的な処理はキューに入れ、送信レートを平準化します。
- 重複したリクエストを避け、プライバシーと鮮度の要件が許す範囲で、再利用できる結果をキャッシュします。
- キーを分けるのは、所有者の管理、支出管理、失効のためです。プラットフォームの上限を回避するために使わないでください。
- トラブルシューティングのため、エンドポイント、モデル、HTTP ステータス、サニタイズしたエラーボディを記録します。
- アカウントレベルの上限を超える処理が必要な場合は、[Discord](https://discord.com/invite/4hXv2f5Q9f) で SandBase サポートにお問い合わせください。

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

同時実行数と 1 分あたりのリクエスト数は別のものです。実際に観測したレイテンシとアカウントレベルの
上限に合わせて、両方を調整してください。

::: info 1 日あたりの無料 API 呼び出し
組織ごとに UTC の 1 日あたり 100 回までの無料データ API 呼び出しは、課金上の無料枠であり、レート制限ではありません。無料枠を超えた呼び出しは拒否されず、呼び出しごとに課金されます。[1 日あたりの無料 API 呼び出し](/guides/billing#daily-free-api-calls)を参照してください。
:::

::: tip 同時実行数
タスクの送信は、アカウントレベルに応じて組織が同時に実行できるタスク数によっても制限されます。対象は、Bronze と Silver では `POST /v1/run` と `/v1/api/*` のすべてのモデルタイプ、およびすべてのエンドポイントでの動画タスクです。
この `429` のメッセージは `organization concurrency limit exceeded` で、一定時間の経過ではなく、実行中のタスクが完了した時点で解消されます。[同時実行数の上限](/guides/concurrency-limits)を参照してください。
:::

## 関連ガイド {#related-guidance}

- [エラー処理](/guides/error-handling)
- [ストリーミング](/guides/streaming)
- [API エラーリファレンス](/api-reference/errors)
- [API キー](/getting-started/api-keys)

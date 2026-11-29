---
i18nSource: 7ac5e20719822439
title: 同時実行数の上限
description: 組織で同時に実行できるタスク数、アカウントレベルに応じた上限の拡張方法、動画送信時の 429 と 402 の対処方法。
---

# 同時実行数の上限 {#concurrency-limits}

同時実行数の上限は、組織が同時に進行中にできるタスク数を制御します。各組織にはアカウントレベルがあり、そのレベルによって同時実行数の上限が決まります。上限に達すると、下記のチェック対象エンドポイントへの新しい送信は、実行中のタスクのいずれかが完了するまで `429` で拒否されます。キューには入りません。

この上限は、すべての API キーをまたいだ組織全体に適用されます。どの送信がチェックされるかはエンドポイントによって異なります。

- `POST /v1/run` と `/v1/api/{vendor}/...` 経由の Platform API 呼び出しは、Bronze と Silver では画像、音声、LLM、データ API 操作を含むすべてのモデルタイプでチェックされます。Gold と Platinum では動画タスクのみがカウントされます。
- Chat Completions、Responses、Messages、OpenAI Images、およびプロトコル互換の Gemini と Volcengine のエンドポイントなど、その他のエンドポイントでは、動画の送信のみがチェックされます。

## 仕組み {#how-it-works}

チェック対象のタスクを送信すると、SandBase は組織内で現在進行中のタスク数をカウントします。つまり、`pending` または `running` 状態のタスクです。その数がすでに上限に達している場合、送信は即座に `429` で拒否されます。タスクは作成されず、課金も発生しません。

Bronze と Silver では、このカウントは動画だけでなく、組織内の進行中リクエストすべてを対象にします。チェック対象のタスクを送信した時点でまだ開いているストリーミングの chat completion は、1 スロットを使用します。同じ組織で長時間のストリーミング chat と動画ジョブを実行している場合は、容量計画の際にそれらすべてを考慮してください。Gold と Platinum では、進行中の動画タスクのみがカウントされます。

タスクが最終状態（`completed`、`failed`、または `timeout`）に達すると、すぐに 1 スロットが解放されます。そちらで何かを解放する必要はありません。スロットはタイマーではなくタスクの完了時に解放されるため、この `429` は分単位の [rate limit](/guides/rate-limiting) とは異なります。一定時間待ってもスロットが空く保証はありません。代わりに、自分のタスクのいずれかが完了するのを待ってください。

## デフォルトの上限 {#default-limits}

新しい組織はすべて **Bronze** から始まり、同時実行数の上限は 2 タスクです。レベルは、1 回の成功したチャージ額に基づいて自動的に上がります。

| レベル | 1 回のチャージ額 | 同時実行数 |
|-------|---------------|-------------|
| Bronze | デフォルト | 2 タスク |
| Silver | $10 以上 | 10 タスク |
| Gold | $100 以上 | 20 動画 |
| Platinum | $500 以上 | 100 動画 |
| Diamond | 営業に問い合わせ | カスタム |

- **累計ではなく、1 回のチャージ額です。** $60 のチャージを 2 回行っても Silver のままです。$100 のチャージを 1 回行うと Gold に上がります。
- **アップグレードのみです。** 後からより少額のチャージをしても、レベルが下がることはありません。
- **有料チャージのみが対象です。** プロモーションクレジット、サインアップクレジット、クーポンではレベルは変わりません。
- **すぐに反映されます。** 支払いが成功すると、次のリクエストから新しい上限が適用されます。
- **Gold と Platinum は動画のみをカウントします。** それ以外の進行中タスクはスロットを使用しません。LLM と画像リクエストの分単位の上限は [Rate limits](/guides/rate-limiting#default-limits-by-account-level) に記載されています。

## 上限を増やす {#increasing-your-limit}

上限を引き上げる最も直接的な方法は、上の表で次のしきい値に達する 1 回のチャージを行うことです。

100 を超える同時進行の動画、または月次のクレジットラインが必要な場合は、**Diamond** レベルについて [営業に問い合わせ](https://www.sandbase.ai/contact-sales) るか、[contact@sandbase.ai](mailto:contact@sandbase.ai) までメールしてください。Diamond の上限は、ワークロードに応じて SandBase の営業と合意して決定されます。レベルは SandBase チームによって設定され、チャージによって変更されることはありません。

## 動画送信時のクレジット確認 {#credit-check-on-video-submissions}

同時実行数のチェックに加えて、SandBase は受け付ける前に各動画タスクのコストを見積もります。見積もりが利用可能クレジット（残高とクレジットラインの合計）を上回る場合、送信は `402` で拒否されます。タスクは作成されず、課金も発生しません。

- 各送信は現在の残高に対してチェックされます。実行中のタスクはまだ課金されていないため、複数の動画を一度に送信する場合は余裕を持たせてください。
- モデルの価格が、実行後にのみ存在する出力に依存する場合、事前にコストを見積もることはできません。送信は受け付けられ、タスク完了時に通常どおり課金されます。

## 同時実行エラーの扱い {#handling-concurrency-errors}

### 429: 同時実行数の上限に達しました {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

`Retry-After` ヘッダーは送信されません。上限は事前に分かっているため、最も確実な方法はそれを超えないことです。クライアント側で同時に進行させる動画タスク数を制限し、前のタスクが完了してから次のタスクを送信してください。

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

それでも `429` が返る場合、たとえば同じ組織内の別サービスも送信しているなどの理由があるなら、待機して再試行してください。ジッター付きの指数バックオフを使い、短いループで再試行し続けるのではなく、上限回数に達したら諦めてください。

### 402: この動画にはクレジットが不足しています {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

再試行しないでください。チャージするか、より短い長さまたはより低い解像度で、より安価なものを選んでください。

### 互換 API {#compatible-apis}

プロトコル互換エンドポイントは、独自のネイティブ形式でこれらのエラーを返します。たとえば、Volcengine 互換の `/api/v3/contents/generations/tasks` エンドポイントは、`429` に対して `RateLimitExceeded` を、`402` に対して `AccountOverdueError` を返します。

## 関連項目 {#related}

- [Rate limits](/guides/rate-limiting): 1 分あたりのリクエスト上限
- [Pricing](/guides/billing): クレジットとチャージ
- [Errors](/api-reference/errors): すべてのエラーコード
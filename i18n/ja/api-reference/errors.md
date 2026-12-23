---
i18nSource: 71b2b38016497f33
title: API エラー
description: SandBase API のエラーを、HTTP ステータス、エンドポイントの種類、定義済みのレスポンス形式、再試行の安全性に基づいて処理します。
---

# API エラー {#api-errors}

SandBase は標準の HTTP ステータスコードを使用しますが、すべてのエンドポイントに共通するエラー本文の形式はありません。まず HTTP ステータスで分岐し、次に呼び出したエンドポイントのドキュメントに記載されたレスポンススキーマで解析してください。すべてのエラーに `code`、`param`、`message`、または `request_id` が含まれていることを前提にしないでください。

## レスポンスの形状 {#response-shapes}

コアのミドルウェアといくつかの `/v1/*` エンドポイントは、フラットなエラーを返します。

```json
{"error":"organization rate limit exceeded"}
```

Agents プラットフォームのリソース（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、`/v1/skills*`）は、安定した `code` を持つ OpenAI 形式のオブジェクトを返します。[Agents プラットフォームのエラー](#agents-platform-errors)を参照してください。

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API（`/events/webhooks*`）は `{"code":<http status>,"message":"..."}` を返します。[Webhooks](/api-reference/webhooks#authentication-and-errors) を参照してください。

OpenAI 互換エンドポイントは、OpenAI 互換のエンベロープを保持します。`POST /v1/messages` は Anthropic 互換のエンベロープを保持します。

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

公開オペレーションの正確なステータスコードとスキーマについては、[OpenAPI 仕様](/openapi.yaml)を参照してください。

## HTTP ステータスの扱い {#http-status-handling}

| ステータス | 一般的な意味 | クライアントの対応 |
|---|---|---|
| `400` | 無効な入力、またはサポートされていないパラメーター | エンドポイントと選択したモデルスキーマを使ってリクエストを修正してください。 |
| `401` | 認証情報がない、無効、失効済み、または期限切れ | 認証情報を置き換えるかローテーションしてください。変更なしで再試行しないでください。 |
| `402` | リクエストに資金を充当できない、または支出上限に達した | 再試行する前に残高またはキーの上限を解消してください。 |
| `403` | 認証情報に権限がない、または互換性エンドポイントが支出失敗を 403 にマッピングしている | エンドポイント固有のエンベロープを確認し、権限のあるキーを使用してください。 |
| `404` | モデルまたはリソースが呼び出し元から利用できない | 現在のモデル ID またはリソース ID を確認してください。 |
| `409` | リソース状態の競合 | 再試行してよいか判断する前に最新の状態を読み取ってください。 |
| `422` | 意味的に無効なリソース入力 | 文書化されたフィールド値を修正してください。 |
| `429` | 組織ごとの 1 分あたりのリクエスト上限、または同時実行上限 | 操作を安全に繰り返せる場合は、上限付きのバックオフとジッターを使って再試行してください。 |
| `500`, `502`, `503`, `504` | SandBase または上流の障害 | 操作を安全に繰り返せる場合のみ再試行してください。 |

この表のすべてのステータスが、すべてのエンドポイントで文書化されているわけではありません。正式な情報は、各オペレーションの OpenAPI レスポンス定義を参照してください。

## 認証エラー {#authentication-errors}

文書化されている認証メッセージには次のものがあります。

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

スコープ外で使用されたスコープ付きキーは、`403` とともに、次のネストされた本文を返します。`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents プラットフォームのリソースは、自身のエンベロープ内で同じ `code` を返します。

標準エンドポイントには `Authorization: Bearer $SANDBASE_API_KEY` を使用してください。`POST /v1/messages` は `x-api-key` も受け付けます。プロトコル互換の Google エンドポイントは、それぞれサポートするキーヘッダーをドキュメントに記載しています。

失効したキーは再有効化できません。代替キーを作成し、利用側アプリケーションを更新して検証したうえで、古いキーへの残存参照をすべて削除してください。

## レート制限 {#rate-limits}

`organization rate limit exceeded`（`429`）は、組織が LLM の 1 分あたりリクエスト上限に達したことを意味し、その上限はすべての API キーで共有されます。デフォルトはアカウントレベルによって異なります。SandBase が組織に設定した上限がある場合は、それが適用されます。画像リクエストと無料モデル（`:free`）のリクエストには、それぞれ独自の 1 分あたり上限があります。`429` メッセージは `Image rate limit reached` または `Free model rate limit reached` で始まり、該当する上限と、上限を引き上げるために必要なチャージ額が示されます。プロトコル互換エンドポイントは、これらのエラーを独自のエンベロープで返します。具体的な数値については、[レート制限](/guides/rate-limiting#default-limits-by-account-level)を参照してください。

レスポンスに `Retry-After` が含まれる場合は、それに従ってください。含まれない場合は、ジッター付きの上限付き指数バックオフを使用してください。リクエストを平準化するパターンについては、[レート制限](/guides/rate-limiting)を参照してください。

タスク送信には、さらに 2 つのチェックがあります。`organization concurrency limit exceeded`（`429`）は、組織で進行中のタスク数が、アカウントレベルで許可される上限に達していることを意味します。実行中のタスクが完了すると解消されます。Bronze と Silver では、`POST /v1/run` と `/v1/api/*` のすべてのモデルタイプ、およびその他のエンドポイントでの動画の送信に適用されます。Gold と Platinum では動画タスクのみがカウントされます。`insufficient credit for estimated video cost`（`402`）は、見積もりコストが残高と与信枠（クレジットライン）の合計を上回っていることを意味します。再試行する前にチャージしてください。[同時実行数の上限](/guides/concurrency-limits)を参照してください。

## 再試行の安全性 {#retry-safety}

次の順序で判断してください。

1. オペレーションがすでに外部から見える効果を生んでいるかどうかを判断します。
2. 変更なしの `400`、`401`、`402`、`403`、`404`、または `422` リクエストは再試行しないでください。
3. `409` については、再試行する前に現在のリソース状態を読み取ってください。
4. `429` と一時的な `5xx` レスポンスは、上限を設けた少ない回数に限って再試行してください。
5. 作成、トリガー、アップロード、外部アクションのリクエストを繰り返す前に、そのオペレーションが冪等であるか、アプリケーション側で重複を解消できるかを確認してください。

適切な待機時間は次のとおりです。

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

## Agents プラットフォームのエラー {#agents-platform-errors}

Agents、Sessions、Skills、MCP connections、Secrets は 1 つのエンベロープを返します。ほとんどのコードでは、`message` は固定の安全な文言です。`invalid_request` には、どの入力形状やオプションがサポートされていないかなどの短い説明が含まれる場合があります。`message` ではなく `code` で分岐してください。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` は 401 の場合は `authentication_error`、5xx の場合は `server_error`、それ以外は `invalid_request_error` です。

| HTTP | `code` | 意味 | 対処 |
|---|---|---|---|
| 400 | `invalid_request` | フィールドの形式が不正または不明、検証失敗、またはサポートされていないオプション | リクエストを修正してください。変更せずに再試行しないでください |
| 400 | `skill_not_found` | 参照された Skill またはバージョンが利用できません | Agent の `skills` を修正してください |
| 401 | `unauthorized` | API キーヘッダーがない、無効、または競合している | `Authorization` / `X-API-Key` を確認してください |
| 402 | `spending_limit_exceeded` | キーの支出上限に達したか、組織の残高が不足しています | クレジットを追加するか、上限を引き上げてください |
| 403 | `insufficient_scope` | そのキーはスコープ付きで、Agents リソースを使用できません | Console で作成された標準キーを使用してください |
| 403 | `org_disabled` | 組織が Agents の実行を許可されていません | [Discord](https://discord.com/invite/4hXv2f5Q9f) でサポートに連絡してください |
| 404 | `not_found` | そのリソースは組織内に存在しません | ID を確認してください |
| 409 | `conflict` | 古い `row_version`、変更を許可しない状態、または異なる本文で再利用された `Idempotency-Key` | リソースを再取得してから判断してください |
| 409 | `session_input_pending` | 以前の入力がまだ配信中です | 待機してください。新しいキーで再送しないでください |
| 409 | `session_input_expired` | 入力の受け付け期限が切れています | 再送信する前に履歴を確認してください |
| 409 | `session_environment_unavailable` | 実行環境が利用できません | 待機するか、新しい Session を作成してください |
| 413 | `request_too_large` | リクエスト本文、またはそこから固定された Session 設定がサイズ上限を超えています | より小さい本文を送信してください。変更せずに再試行しないでください |
| 429 | `quota_exceeded` | Agents のクォータを超えました | 後で再試行してください |
| 502 | `executor_rejected`, `executor_contract_error` | 実行レイヤーがリクエストを拒否したか、予期しない応答を返しました | Agent の設定を確認してから再試行してください |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 依存先が一時的に利用できません | バックオフ付きで、同じ `Idempotency-Key` を使って再試行してください |

`skill_runtime_incompatible` も発生する場合があります。これは `internal error` というメッセージで 503 として返されます。

## ストリーミングの失敗 {#streaming-failures}

ストリームが開始された後は、新しい HTTP 応答ではなく、そのプロトコルのストリーム形式でエラーが届く場合があります。ストリームは未完了として扱い、アプリケーションに必要な部分出力は保持し、リクエストの再生成が安全な場合にのみ再試行してください。すべてのプロバイダーが同じ終了イベントや終了理由を返すとは想定しないでください。

## 運用時のデバッグ {#operational-debugging}

エンドポイント、HTTP ステータス、選択したモデル ID またはリソース ID、タイムスタンプ、サーバーから返された安全なリクエスト識別子を記録してください。Authorization ヘッダー、API キー、認証情報の値、機密性の高いプロンプトの内容は絶対にログに記録しないでください。

組織のリクエスト履歴を確認するには [Developer → Activities](https://www.sandbase.ai/console/activities) を使用してください。継続的な失敗を報告する際は、機密情報を除去したリクエストのメタデータと、問題を再現できる最小限のリクエストを含めてください。

## 関連項目 {#see-also}

- [認証](/api-reference/authentication)
- [エラーと再試行](/guides/error-handling)
- [レート制限](/guides/rate-limiting)
- [AI 可読エラーガイド](/for-agents/errors)
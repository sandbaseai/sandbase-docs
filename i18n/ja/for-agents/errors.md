---
i18nSource: 5a1c3cd4c6fe37bc
title: AIで読みやすいエラーガイド
description: SandBase API のエラーを、エンドポイントの種類、HTTP ステータス、再試行の安全性、文書化されたレスポンス形式ごとに処理します。
---

# AI クライアントのエラーハンドリング {#error-handling-for-ai-clients}

SandBase は単一の共通エラースキーマを公開しません。まず HTTP ステータスで分岐し、その後、エンドポイントファミリーごとに文書化されたレスポンス形状を解析してください。すべてのレスポンスに `code`、`param`、`request_id`、または特定のメッセージ文字列が含まれると仮定しないでください。

## 公開レスポンス形状 {#public-response-shapes}

コアの `/v1/*` ミドルウェアおよび一部のモデルまたはリソースエンドポイントは、フラットなエラーを返します:

```json
{"error":"organization rate limit exceeded"}
```

Agents プラットフォームのリソース（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、
`/v1/skills*`）は、安定した `code` を持つ OpenAI スタイルのオブジェクトを返します。詳細は [Agents platform errors](#agents-platform-errors) を参照してください:

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

OpenAI 互換ゲートウェイは OpenAI 互換のエンベロープを維持します。`POST /v1/messages` は
Anthropic 互換のエンベロープを維持します:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP ステータスの扱い {#http-status-handling}

| Status | 意味 | クライアントの対応 |
|---|---|---|
| `400` | 無効な入力、または未対応のパラメータ | 選択したエンドポイントとモデルスキーマを使ってリクエストを修正する。 |
| `401` | 資格情報がない、無効、失効済み、または期限切れ | 資格情報を置き換えるかローテーションする。変更なしで再試行しない。 |
| `402` | リクエストに資金を充当できない、または支出上限に達した | 再試行前に請求またはキーの制限を解決する。 |
| `403` | 資格情報に権限がない、または互換性レイヤーが支出失敗を 403 にマップしている | 文書化されたエンベロープを確認し、認可済みのキーを使用する。 |
| `404` | モデルまたはリソースが見つからない | 現在のモデル名またはリソース ID を確認する。 |
| `409` | リソース状態の競合 | 再試行が安全かどうかを判断する前に、最新のリソース状態を読む。 |
| `429` | 組織の 1 分あたりリクエスト上限、または同時実行上限 | 上限付きの指数バックオフとジッターで再試行する。 |
| `500`, `502`, `503`, `504` | SandBase または上流の一時的な障害 | 操作を繰り返しても安全な場合にのみ再試行する。 |

## 認証とレート制限のメッセージ {#authentication-and-rate-limit-messages}

文書化されている認証メッセージには次が含まれます:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

スコープ付きキーをスコープ外で使用すると、代わりにネストされた本文付きで `403` が返されます: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents プラットフォームのリソースは、自身のエンベロープ内で同じ `code` を返します。

LLM のレート制限メッセージは `organization rate limit exceeded` です（組織の requests-per-minute 制限で、すべての API キーで共有されます）。画像および free-model（`:free`）の制限は、その制限名と、それを引き上げるトップアップを示すメッセージを返します。`429` レスポンスには現在 `Retry-After` または `X-RateLimit-*` ヘッダーは含まれません。デフォルトはアカウントレベルに依存します。詳細は [Rate limits](/guides/rate-limiting#default-limits-by-account-level) と
[Concurrency limits](/guides/concurrency-limits#default-limits) を参照してください。

## モデルとリソースの検索 {#model-and-resource-lookup}

有効なモデル ID を見つけるには `GET /v1/models` を使用し、実行前にモデルを確認するには `GET /v1/models/{id_or_name}` を使用します。リソース ID は不透明なものとして扱い、関連する list または get 操作で検証してください。ID のプレフィックスから別の polling URL を構築しないでください。

## リトライアルゴリズム {#retry-algorithm}

ジッター付きの上限付き指数バックオフを使用します:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

次のルールを適用します:

- `429` はクライアント側で計算した遅延の後に再試行する;
- 一時的な `5xx` レスポンスは、少数回に上限を設けてのみ再試行する;
- 変更されていない `400`、`401`、`402`、`403`、または `404` のリクエストは再試行しない;
- create、trigger、または外部アクションのリクエストを繰り返す前に、冪等性を確認する;
- ストリームが失敗した場合は部分出力を保持し、継続または再開のどちらが安全かを判断する;
- 最終的な HTTP ステータスと、サニタイズされたエンドポイント固有のエラーを呼び出し元に提示する。

## Agents プラットフォームのエラー {#agents-platform-errors}

Agents、Sessions、Skills、MCP connections、Secrets は 1 つのエンベロープを返します。ほとんどのコードでは、`message` は固定の安全な文です。`invalid_request` には、どの入力形状やオプションが未対応かなどの短い説明が含まれる場合があります。`message` ではなく `code` で分岐してください。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` は 401 では `authentication_error`、5xx では `server_error`、それ以外では `invalid_request_error` です。

| HTTP | `code` | 意味 | 対応 |
|---|---|---|---|
| 400 | `invalid_request` | フィールドの形式不正または未知のフィールド、検証失敗、または未対応のオプション | リクエストを修正する。変更なしで再試行しない |
| 400 | `skill_not_found` | 参照された Skill またはバージョンが利用できない | Agent の `skills` を修正する |
| 401 | `unauthorized` | API key ヘッダーがない、無効、または競合している | `Authorization` / `X-API-Key` を確認する |
| 402 | `spending_limit_exceeded` | キーの支出上限、または組織の残高が尽きた | クレジットを追加するか、上限を引き上げる |
| 403 | `insufficient_scope` | キーにスコープがあり、Agents リソースを使用できない | 標準の Console 作成キーを使用する |
| 403 | `org_disabled` | 組織が Agents の実行を許可されていない | サポートに連絡する |
| 404 | `not_found` | リソースが組織内に存在しない | ID を確認する |
| 409 | `conflict` | 古い `row_version`、変更を許可しない状態、または異なる本文で再利用された `Idempotency-Key` | リソースを再読み込みしてから判断する |
| 409 | `session_input_pending` | 以前の入力がまだ配信中である | 待機する。新しいキーで再送しない |
| 409 | `session_input_expired` | 入力の受け入れ期限が切れた | 再送前に履歴を確認する |
| 409 | `session_environment_unavailable` | 実行環境が利用できない | 待機するか、新しい Session を作成する |
| 413 | `request_too_large` | リクエスト本文、またはそこから固定された Session 設定がサイズ上限を超えている | より小さい本文を送る。変更なしで再試行しない |
| 429 | `quota_exceeded` | Agents のクォータを超過した | 後で再試行する |
| 502 | `executor_rejected`, `executor_contract_error` | 実行レイヤーがリクエストを拒否した、または予期しない応答を返した | Agent 設定を確認してから再試行する |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 依存先が一時的に利用できない | バックオフしつつ、同じ `Idempotency-Key` で再試行する |

`skill_runtime_incompatible` も現れる場合があります。これは `internal error` というメッセージで 503 として返されます。

## ストリーミング失敗 {#streaming-failures}

ストリーミング応答が開始された後に失敗が発生すると、新しい HTTP ステータスではなく、プロトコルのストリーム形式で届く場合があります。ストリームは不完全として扱い、閉じ、アプリケーションに必要な部分コンテンツを保持し、リクエストを繰り返しても安全な場合にのみ再試行してください。

## 関連項目 {#see-also}

- [Error Codes](/api-reference/errors) — 公開レスポンス形式と一般的な HTTP ステータス
- [Rate limits](/guides/rate-limiting) — 429 の扱いとリクエスト平滑化
- [Errors and retries](/guides/error-handling) — 実装パターン
- [Authentication](/api-reference/authentication) — サポートされる資格情報とキーのライフサイクル
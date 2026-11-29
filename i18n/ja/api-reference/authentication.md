---
i18nSource: 1ca587f67952664e
title: API認証
description: Bearerトークンと、対応するプロトコル互換のAPIキー用ヘッダーでSandBase APIを認証します。
---

# 認証 {#authentication}

SandBase は公開 API リクエストの認証に API キーを使用します。このページでは、サポートされている統合方法とキー管理のベストプラクティスを説明します。Console の認証とその内部 API は公開 API 契約の対象外です。

## 認証方法 {#authentication-methods}

標準の SandBase `/v1/*` エンドポイントでは Bearer トークンが必要です。Anthropic Messages と Google Gemini 互換の操作では、それぞれの SDK 互換 API キーの配置方法も受け付けます。

### Bearer トークン {#bearer-token}

`Authorization` ヘッダーにキーを含めます:

```http
Authorization: Bearer sk-your-api-key
```

これは OpenAI 互換 SDK で使われる標準的な方法です。

### Anthropic Messages: x-api-key ヘッダー {#anthropic-messages-x-api-key-header}

`x-api-key` ヘッダーにキーを含めます:

```http
x-api-key: sk-your-api-key
```

このヘッダーは `POST /v1/messages` でのみサポートされます。その他の公開エンドポイントはこれを抽出しません。Chat Completions、`/v1/run`、および resource API には Bearer 認証を使用してください。

### 優先順位 {#priority}

`POST /v1/messages` に限り、両方のヘッダーが存在する場合は `x-api-key` が優先されます。

### Google Gemini 互換 API キー {#google-gemini-compatible-api-keys}

Gemini GenerateContent と Interactions の操作では、`x-goog-api-key`、`Authorization: Bearer …`、または `key` クエリパラメータをこの優先順位で受け付けます。クエリ文字列の認証情報はログやブラウザ履歴に残る可能性があるため、ヘッダーの使用を推奨します。サポートされているパスについては [Google Gemini](/api-reference/gemini-generate-content) と [Gemini Interactions](/api-reference/gemini-interactions) を参照してください。

### 抽出ロジック {#extraction-logic}

標準エンドポイントは `Authorization: Bearer <key>` のみを読み取ります。Anthropic Messages のミドルウェアはまず `x-api-key` を読み取り、その後 Bearer ヘッダーにフォールバックします。Agents プラットフォームの resource は `Authorization: Bearer` または `X-API-Key` を受け付けます（下記参照）。[webhook Events API](/api-reference/webhooks)（`/events/webhooks*`）もどちらのヘッダーも受け付け、両方が存在する場合は Bearer ヘッダーを使用します。サポートされている認証情報がない場合は `401 Unauthorized` が返されます。

### Agents プラットフォームの resource {#agents-platform-resources}

`/v1/agents*`（`/v1/agents/sessions*` を含む）、`/v1/mcp-connections*`、`/v1/secrets*`、
および `/v1/skills*` は、いずれかのヘッダーでキーを受け付けます:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- `Authorization: Bearer` と `X-API-Key` の両方が送信された場合、同じキーでなければなりません。異なる値の場合は `401 unauthorized` が返されます。いずれかのヘッダーの重複送信でも 401 が返されます。
- `OpenAI-Beta` は任意です。存在する場合は `agents=v1` でなければなりません。
- 読み取りリクエストには `agents.read` 権限が必要で、書き込みには `agents.write` が必要です。標準の Console 作成キーは両方を持ちます。CLI Login keys のような SandBase 発行のスコープ付きキーは `403 insufficient_scope` を返します。
- `402 spending_limit_exceeded` は、キーの spending limit または組織の残高が尽きたことを意味します。
- 失敗時は、下に示すフラットな `{"error": "…"}` 形式ではなく、[Agents error envelope](/api-reference/errors#agents-platform-errors) が使用されます。

## API キーの形式 {#api-key-format}

Console で新規作成された API キーは次の形式です:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| コンポーネント | 説明 |
|-----------|-------------|
| `sk-` | 標準の "secret key" プレフィックス |
| `xxxx...` | 32 バイトのランダム値から生成された 64 文字の 16 進数 |

従来の `sk-sb-...` キーは、期限切れになるか取り消されるまで引き続き使用できます。クライアントは、プレフィックスや長さで認証情報を拒否するのではなく、キーを不透明な文字列として扱うべきです。

::: warning
API キーをクライアント側コード、公開リポジトリ、またはログに公開しないでください。パスワードのように扱ってください。
:::

## API キーの作成 {#create-api-keys}

### Console から {#via-console}

1. [SandBase Console](https://www.sandbase.ai/console) にログインする
2. **Developer → API Keys** を開く
3. **New key** をクリックする
4. キーに説明的な名前を付ける（例: "Production Backend", "Development"）
5. キーをすぐにコピーする — 再表示されません

### キーのプロパティ {#key-properties}

| プロパティ | 説明 |
|----------|-------------|
| Name | 識別用の人間が読めるラベル |
| Organization | このキーが属する org |
| Enabled | キーが有効かどうか |
| Spending Limit | キーごとの任意の支出上限 |
| Expires At | 任意の有効期限 |
| Created At | キーが作成された日時 |

標準の Console 作成キーは、ドキュメント化された公開 API に対して組織レベルのアクセスを使用します。CLI Login keys のような SandBase 発行の認証情報は、制限されたスコープを持つ場合があります。Console は、標準キーに対するユーザー選択スコープを公開しません。

## キーのライフサイクル {#key-lifecycle}

### ローテーション {#rotation}

キーをローテーションするには:

1. Console で新しいキーを作成する
2. アプリケーションを更新して新しいキーを使用する
3. 新しいキーが本番環境で動作することを確認する
4. 古いキーを取り消す

::: tip
ダウンタイムを避けるため、古いキーを取り消す前に必ず新しいキーを作成してください。
:::

### 取り消し {#revocation}

取り消されたキーでは新しいリクエストを認証できません。API は次のメッセージとともに `401 Unauthorized` を返します:

```json
{"error":"API key has been revoked"}
```

### 期限切れ {#expiration}

キーには任意で有効期限を設定できます。期限切れのキーは次のメッセージとともに `401 Unauthorized` を返します:

```json
{"error":"API key has expired"}
```

## エンドポイントの認証要件 {#endpoint-authentication-requirements}

| Endpoint | Auth Method | Description |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI-compatible Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents platform resources |

SandBase Console は別のブラウザ認証フローを使用します。その内部リクエストはサポートされている公開エンドポイントではなく、統合から使用してはいけません。

## 組織の分離 {#organization-isolation}

API キーは組織にスコープされます。キーで認証する場合:

- 自分の組織に属する resource のみアクセスできます
- 使用量と請求は組織ごとに追跡されます

## エラーレスポンス {#error-responses}

| HTTP Status | Message | Cause |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | キーが提供されていない |
| 401 | `invalid API key` | データベースにキーが見つからない |
| 401 | `API key has been revoked` | キーが無効化された |
| 401 | `API key has expired` | キーが有効期限を過ぎた |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | キー単位の spending limit に達した; エンドポイントのドキュメント化された error contract を確認してください |
| 403 | `API key is not authorized for this endpoint` | スコープ外のエンドポイントでスコープ付きキーが使用された |

これらのメッセージは、`403` の scope エラーを除き、フラットな `{"error":"<message>"}` 本文で返されます。model および account エンドポイントでは、`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}` が使用されます。Agents プラットフォームの resource では、`code` が `insufficient_scope` の [Agents error envelope](/api-reference/errors#agents-platform-errors) が使用されます。
## セキュリティのベストプラクティス {#security-best-practices}

### 実施すること {#do}

- **キーは環境変数に保存する** — ソースコードにキーをハードコードしない
- **環境ごとに別々のキーを使う** — 開発、ステージング、本番で異なるキーを使用する
- **有効期限を設定する** — セキュリティポリシーに適したローテーション間隔を選ぶ
- **使用状況を監視する** — Console で予期しないアクティビティを確認する
- **公開 API アクセスが必要なワークロードにのみ標準キーを使う** — スコープ付きの CLI Login 認証情報は管理されたフローのまま保持する

### 実施しないこと {#don-t}

- **キーをバージョン管理にコミットしない** — `.env` を `.gitignore` に追加する
- **無関係なアプリケーション間で 1 つのキーを共有しない** — キーを分けることでローテーションとインシデント対応が安全になる
- **クライアントサイドのコードにキーを露出しない** — 必ずバックエンド経由でプロキシする
- **API キーをログに出力しない** — アプリケーションログ内のキーはマスクする

### 環境変数の例 {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## キーごとのレート制限 {#rate-limiting-by-key}

リクエスト制限は、組織ごとにアカウントレベルで設定され、その組織のすべての API キーで共有されるため、キーを増やしても上限は上がりません。API は残りクォータのヘッダーを送信しません。

制限の詳細と 429 レスポンスの処理については、[レート制限](/guides/rate-limiting) を参照してください。
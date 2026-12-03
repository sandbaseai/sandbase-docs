---
i18nSource: 1ca587f67952664e
title: API 認証
description: Bearer トークンと、対応するプロトコル互換の API キーヘッダーを使って SandBase API を認証します。
---

# 認証 {#authentication}

SandBase は公開 API リクエストの認証に API キーを使用します。このページでは、サポートされている連携方法とキー管理のベストプラクティスを説明します。Console の認証とその内部 API は、公開 API の仕様には含まれません。

## 認証方法 {#authentication-methods}

標準の SandBase `/v1/*` エンドポイントでは Bearer トークンが必要です。Anthropic Messages と Google Gemini 互換の操作では、それぞれのネイティブ SDK と互換性のある API キーの指定方法も使用できます。

### Bearer トークン {#bearer-token}

`Authorization` ヘッダーにキーを含めます。

```http
Authorization: Bearer sk-your-api-key
```

これは OpenAI 互換 SDK で使われる標準的な方法です。

### Anthropic Messages: x-api-key ヘッダー {#anthropic-messages-x-api-key-header}

`x-api-key` ヘッダーにキーを含めます。

```http
x-api-key: sk-your-api-key
```

このヘッダーは `POST /v1/messages` でのみサポートされます。その他の公開エンドポイントはこのヘッダーを読み取りません。Chat Completions、`/v1/run`、リソース API には Bearer 認証を使用してください。

### 優先順位 {#priority}

`POST /v1/messages` に限り、両方のヘッダーがある場合は `x-api-key` が優先されます。

### Google Gemini 互換 API キー {#google-gemini-compatible-api-keys}

Gemini GenerateContent と Interactions の操作では、`x-goog-api-key`、`Authorization: Bearer …`、`key` クエリパラメーターをこの優先順位で受け付けます。クエリ文字列の認証情報はログやブラウザ履歴に残る可能性があるため、ヘッダーを使用してください。サポートされているパスについては、[Google Gemini](/api-reference/gemini-generate-content) と [Gemini Interactions](/api-reference/gemini-interactions) を参照してください。

### キーの読み取り順序 {#extraction-logic}

標準エンドポイントは `Authorization: Bearer <key>` のみを読み取ります。Anthropic Messages のミドルウェアはまず `x-api-key` を読み取り、ない場合は Bearer ヘッダーを使用します。Agents プラットフォームのリソースは `Authorization: Bearer` と `X-API-Key` のどちらも受け付けます（後述）。[webhook Events API](/api-reference/webhooks)（`/events/webhooks*`）もどちらのヘッダーも受け付け、両方がある場合は Bearer ヘッダーを使用します。サポートされている認証情報がない場合は `401 Unauthorized` が返されます。

### Agents プラットフォームのリソース {#agents-platform-resources}

`/v1/agents*`（`/v1/agents/sessions*` を含む）、`/v1/mcp-connections*`、`/v1/secrets*`、`/v1/skills*` は、どちらのヘッダーでもキーを受け付けます。

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- `Authorization: Bearer` と `X-API-Key` の両方を送信する場合は、同じキーを指定する必要があります。値が異なると `401 unauthorized` が返されます。どちらかのヘッダーを重複して送信した場合も 401 が返されます。
- `OpenAI-Beta` は任意です。指定する場合は `agents=v1` である必要があります。
- 読み取りリクエストには `agents.read` 権限、書き込みには `agents.write` 権限が必要です。Console で作成した標準キーには両方の権限があります。CLI Login キーなど、SandBase が発行するスコープ付きキーでは `403 insufficient_scope` が返されます。
- `402 spending_limit_exceeded` は、キーの支出上限に達したか、組織の残高が不足していることを示します。
- エラーは、下記のフラットな `{"error": "…"}` 形式ではなく、[Agents のエラーエンベロープ](/api-reference/errors#agents-platform-errors)で返されます。

## API キーの形式 {#api-key-format}

Console で新しく作成した API キーは次の形式です。

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| 構成要素 | 説明 |
|-----------|-------------|
| `sk-` | 標準の「シークレットキー」プレフィックス |
| `xxxx...` | 32 バイトのランダム値から生成された 16 進数 64 文字 |

従来の `sk-sb-...` キーは、有効期限が切れるか取り消されるまで引き続き使用できます。クライアントはプレフィックスや長さで認証情報を拒否せず、キーを不透明な文字列として扱ってください。

::: warning
API キーをクライアント側のコード、公開リポジトリ、ログに公開しないでください。パスワードと同じように扱ってください。
:::

## API キーの作成 {#create-api-keys}

### Console から作成する {#via-console}

1. [SandBase Console](https://www.sandbase.ai/console) にログインします
2. **Developer → API Keys** を開きます
3. **New key** をクリックします
4. キーにわかりやすい名前を付けます（例: "Production Backend"、"Development"）
5. キーをすぐにコピーします。キーは再表示されません

### キーのプロパティ {#key-properties}

| プロパティ | 説明 |
|----------|-------------|
| Name | 識別用のわかりやすいラベル |
| Organization | キーが属する組織 |
| Enabled | キーが有効かどうか |
| Spending Limit | キーごとの支出上限（任意） |
| Expires At | 有効期限（任意） |
| Created At | キーの作成日時 |

Console で作成した標準キーは、ドキュメントに記載された公開 API に組織レベルでアクセスできます。CLI Login キーなど、SandBase が発行する認証情報には制限付きのスコープが設定される場合があります。Console では、標準キーのスコープをユーザーが選択することはできません。

## キーのライフサイクル {#key-lifecycle}

### ローテーション {#rotation}

キーをローテーションする手順は次のとおりです。

1. Console で新しいキーを作成します
2. 新しいキーを使用するようにアプリケーションを更新します
3. 新しいキーが本番環境で動作することを確認します
4. 古いキーを取り消します

::: tip
ダウンタイムを避けるため、古いキーを取り消す前に必ず新しいキーを作成してください。
:::

### 取り消し {#revocation}

取り消されたキーでは新しいリクエストを認証できません。API は次のメッセージとともに `401 Unauthorized` を返します。

```json
{"error":"API key has been revoked"}
```

### 有効期限 {#expiration}

キーには任意で有効期限を設定できます。期限切れのキーを使用すると、次のメッセージとともに `401 Unauthorized` が返されます。

```json
{"error":"API key has expired"}
```

## エンドポイントの認証要件 {#endpoint-authentication-requirements}

| エンドポイント | 認証方法 | 説明 |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API キー（Bearer） | Chat Completions |
| `POST /v1/responses` | API キー（Bearer） | OpenAI 互換の Responses API |
| `POST /v1/messages` | API キー（Bearer または x-api-key） | Anthropic Messages |
| `/v1beta/models/*` | API キー（x-goog-api-key、Bearer、またはクエリの key） | Gemini GenerateContent |
| `/v1beta/interactions*` | API キー（x-goog-api-key、Bearer、またはクエリの key） | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API キー（Bearer または X-API-Key） | Agents プラットフォームのリソース |

SandBase Console は、これとは別のブラウザ認証フローを使用します。Console の内部リクエストはサポート対象の公開エンドポイントではないため、連携に使用しないでください。

## 組織の分離 {#organization-isolation}

API キーは組織単位でスコープされます。キーで認証すると、次のようになります。

- アクセスできるのは自分の組織に属するリソースのみです
- 使用量と課金は組織ごとに記録されます

## エラーレスポンス {#error-responses}

| HTTP ステータス | メッセージ | 原因 |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | キーが指定されていない |
| 401 | `invalid API key` | データベースにキーが見つからない |
| 401 | `API key has been revoked` | キーが無効化されている |
| 401 | `API key has expired` | キーの有効期限が切れている |
| 402 またはプロトコル固有の 403 | `API key spending limit exceeded` | キー単位の支出上限に達した。エンドポイントごとに記載されたエラー仕様を確認してください |
| 403 | `API key is not authorized for this endpoint` | スコープ付きキーがスコープ外のエンドポイントで使用された |

これらのメッセージは、`403` のスコープエラーを除き、フラットな `{"error":"<message>"}` 形式の本文で返されます。モデルとアカウントのエンドポイントでは、スコープエラーに `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}` が使用されます。Agents プラットフォームのリソースでは、`code` が `insufficient_scope` の [Agents のエラーエンベロープ](/api-reference/errors#agents-platform-errors)が使用されます。

## セキュリティのベストプラクティス {#security-best-practices}

### 推奨事項 {#do}

- **キーは環境変数に保存する**：ソースコードにキーをハードコードしないでください
- **環境ごとに別のキーを使う**：開発、ステージング、本番で異なるキーを使用します
- **有効期限を設定する**：セキュリティポリシーに合ったローテーション間隔を選びます
- **使用状況を監視する**：Console で想定外のアクティビティがないか確認します
- **標準キーは公開 API へのアクセスが必要なワークロードにのみ使う**：スコープ付きの CLI Login 認証情報は、専用の管理フロー内で使用します

### 禁止事項 {#don-t}

- **キーをバージョン管理にコミットしない**：`.env` を `.gitignore` に追加します
- **関係のないアプリケーション間で 1 つのキーを共有しない**：キーを分けておくと、ローテーションやインシデント対応を安全に行えます
- **クライアント側のコードにキーを公開しない**：必ずバックエンド経由でプロキシします
- **API キーをログに出力しない**：アプリケーションログではキーをマスクします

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

リクエストの上限は組織ごとにアカウントレベルに応じて設定され、組織内のすべての API キーで共有されます。そのため、キーを増やしても上限は上がりません。API は残りクォータを示すヘッダーを返しません。

上限の詳細と 429 レスポンスの処理方法については、[レート制限](/guides/rate-limiting)を参照してください。

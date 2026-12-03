---
i18nSource: eadadb3edba4094d
title: AI が読み取れるドキュメント
description: AI エージェントが SandBase API を見つけて使うために必要な情報を 1 ページにまとめた概要です。
---

# AI 向け API 概要 {#ai-friendly-api-overview}

::: info Session の契約
Session (`ses_*`) は、保存済みの Agent のバージョンを 1 つ実行します。`POST /v1/agents/sessions` で直接作成してください。ランタイムインスタンスは内部でのみ使われ、レスポンスで返されることはありません。
:::

> 人間と AI エージェントの両方に向けた簡潔なリファレンスです。LLM への取り込みに最適化したプレーンテキスト版は [`llms.txt`](https://www.sandbase.ai/docs/llms.txt) を参照してください。

## SandBase とは？ {#what-is-sandbase}

SandBase は AI エージェント向けのインフラストラクチャプラットフォームです。1 つの API キーで、言語、画像、動画、音声、検索、データの各分野で有効化されたモデルと API、さらに Agent ワークフローを利用できます。モデル数は固定ではないため、現在のカタログを確認してください。

## API ベース URL {#api-base-url}

```
https://api.sandbase.ai/v1
```

## 認証 {#authentication}

すべてのリクエストに Bearer トークンが必要です。

```
Authorization: Bearer sk-YOUR_KEY
```

API キーは [Developer → API Keys](https://www.sandbase.ai/console/keys) で取得できます。

## クイック例 {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## コア API {#core-apis}

| メソッド | ルート | 説明 |
|--------|-------|-------------|
| `POST` | `/v1/chat/completions` | OpenAI 互換のチャット。オプション機能の可否は選択したモデルによって異なります |
| `POST` | `/v1/messages` | Anthropic 互換の Messages API |
| `POST` | `/v1/run` | モデル固有のスキーマでモデルの生成リクエストを送信します |
| `GET` | `/v1/run/{id}` | 非同期生成のステータスをポーリングし、結果を取得します |
| `GET` | `/v1/models` | 有効な論理モデルを一覧表示します。既定のタイプは LLM です |
| `GET` | `/v1/models/{id_or_name}` | モデルの詳細、スキーマ、機能、料金を取得します |
| `GET` | `/v1/tasks/{task_id}/cost` | タスクのコストと使用量を取得します |

## その他の API グループ {#additional-api-groups}

コアの生成 API に加えて、SandBase は Agent のライフサイクルを管理する API を提供しています。一般的なワークフローは [AI API ガイド](./full) を、完全な仕様は [OpenAPI 仕様](https://www.sandbase.ai/docs/openapi.yaml) を参照してください。

| グループ | 主なルート | 用途 |
|-------|------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | 保存済みの Agent 定義を作成し、バージョン管理します |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Agent を実行し、入力を送信し、ライブイベントをストリーミングします |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Agent がマウントする、バージョン管理された指示バンドル |
| **MCP 接続とシークレット** | `POST /v1/mcp-connections`, `POST /v1/secrets` | リモート HTTPS MCP ツールと、その書き込み専用 Bearer トークン |

Agents プラットフォームのリソースは `Authorization: Bearer` と `X-API-Key` のどちらでも認証でき、失敗時には `{"error":{"type","code","param","message"}}` を返します。

## 料金モデル {#pricing-model}

従量課金です。料金はモデルごとに異なり、このページとは関係なく変更されることがあります。

- **モデルの料金**: 選択したモデルの現在の計算式と単位を `model_card` から読み取ります
- **トークン料金**: モデルが定義している場合、入力、出力、キャッシュ、推論の各要素が含まれることがあります
- **メディアなどの処理**: リクエスト単位、再生時間、解像度など、モデル固有の単位が使われることがあります
- **データ API**（検索、ソーシャル、スクレイピング、EC、金融）: 各組織には UTC の 1 日あたり 100 回の無料呼び出しがあり、対象のデータ API 全体で共有されます。上限を超えた後も呼び出しはブロックされず、1 回ごとに課金されます。MCP では、対象ツールの `sandbase_inspect` に `pricing.free_quota` が表示され、`sandbase_account` は `free_api_quota`（`daily_limit`、`used_today`、`remaining`、`resets_at`）を返します。詳しくは [1 日あたりの無料 API 呼び出し](/guides/billing#daily-free-api-calls) を参照してください。

`GET /v1/models` で現在のモデル ID を確認し、リクエストを送る前に `GET /v1/models/{id_or_name}` で詳細を確認してください。料金やキャッシュ割引がプロバイダー間で共通だと想定しないでください。

処理がタスク ID を返した場合は、記録されたコストを確認できます。

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## レート制限 {#rate-limits}

LLM、画像、無料モデルのリクエストに対する 1 分あたりの上限と同時実行数の上限は、組織のアカウントレベルによって決まり、その組織のすべての API キーで共有されます。[レート制限](/guides/rate-limiting#default-limits-by-account-level) を参照してください。`429` レスポンスにはクォータや `Retry-After` ヘッダーは含まれません。上限付きの指数バックオフとジッターを使って再試行してください。[エラーガイド](./errors) を参照してください。

---

## 関連情報 {#further-reading}

- [AI API ガイド](./full) — 主なワークフロー、リクエストとレスポンスの形式、curl の例
- [モデルと料金](./models) — モデルのリアルタイムな検出、料金、機能に関するガイダンス
- [エラーガイド](./errors) — ドキュメント化されたレスポンス形式、HTTP の扱い、安全な再試行
- [OpenAPI 仕様](https://www.sandbase.ai/docs/openapi.yaml) — 機械可読な OpenAPI 3.1

## プレーンテキスト版（AI エージェント向け） {#plain-text-versions-for-ai-agents}

| ファイル | URL | 内容 |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | 簡潔な要約（約 60 行） |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | AI 向けの詳細な API ガイド |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | 機械可読な OpenAPI 3.1 仕様 |

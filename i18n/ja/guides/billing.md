---
i18nSource: 9b70935eb68b9dc1
title: 料金と利用状況
description: 最新のモデル料金を確認し、タスクのコストを把握して、SandBase の請求を安全に管理します。
---

# 価格と利用 {#pricing-and-usage}

SandBase は従量課金制を採用しています。モデルの利用可否、価格式、キャッシュ倍率、機能固有の
料金は個別に変更される可能性があるため、統合側ではコピーした価格表に頼らず、最新のメタデータを
読み取る必要があります。

## 日次の無料 API 呼び出し {#daily-free-api-calls}

各組織には、UTC 日ごとに 100 回の無料データ API 呼び出し（検索、ソーシャル、スクレイピング、e コマース、金融）が付与されます。  
この上限は、対象となるすべてのデータ API と組織のすべてのキーで共有され、00:00 UTC にリセットされます。LLM と
メディアモデルは対象外です。一部のデータ API も対象外です。たとえば、より高額なものや式ベースで課金されるもの、
一部のバッチエンドポイント、crawl エンドポイント、Xiaohongshu PGY、Douyin Xingtu の `kol-*` ルートなどは、最初の呼び出しから
課金されます。ツールを確認するには `sandbase_inspect` を実行してください。対象ツールには `pricing.free_quota` があり、
それがないツールは常に課金されます。

- 上限内の呼び出しは課金されず、残高が 0 の組織でも利用できます。
- 100 回目の呼び出し以降も、対象呼び出しは動作し続け、ツールに表示される価格で 1 回ごとに課金されます。上限を使い切ったことを理由に拒否されたり、レート制限されたりすることはありません。
- 未使用の呼び出しは翌日に繰り越されません。

[SandBase MCP tools](/setup/) では、`sandbase_inspect` が対象ツールに `pricing.free_quota`
（`daily_limit`、`scope`、`resets`）を付与します。`sandbase_account` は本日の上限を `free_api_quota` として返し、
`daily_limit`、`used_today`、`remaining`、`resets_at` を含みます。`used_today` と `remaining` は、件数が一時的に
利用できない場合は省略されます。実行が確定した後、`sandbase_run` と `sandbase_run_get` は `free_quota_status` を報告します。
`free`（上限内でカバーされた）、`overage`（上限を使い切った後に課金された）、`degraded`（上限件数が利用できなかったため課金されなかった）のいずれかです。

## Console で請求を管理する {#manage-billing-in-the-console}

**Developer → Billing** を使用して、残高の確認、クレジットの購入、自動チャージの設定、クーポンの引き換え、組織で利用可能な請求設定の管理を行います。組織レベルのリクエスト数、トークン数、コストの概要は **Developer → Activities → Usage** で確認できます。

::: info 公開 API の境界
残高、チャージ、請求エクスポート、組織全体の利用状況エンドポイントは、現時点ではサポート対象の公開 API には含まれていません。Console のネットワークリクエストを自動化したり、内部の Console ルートに依存したりしないでください。
:::

## 現在のモデル価格を確認する {#read-current-model-pricing}

まず、有効なモデルを見つけます。

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

次に、その完全な model card を取得します。

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

一覧エンドポイントは発見用途に最適化されており、詳細なトークン価格、キャッシュ価格、推論価格は意図的に省略されています。選択したモデルの詳細な価格は、詳細レスポンス内の `model_card` から確認してください。すべての LLM、メディアモデル、埋め込みモデル、または API 機能に適用される共通の式はありません。

## 1 つのタスクの記録済みコストを確認する {#check-one-task-s-recorded-cost}

操作が task ID を返す場合は、その決済レコードを照会します。

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

レスポンスでは、現在の `cost` と `estimated_cost` が区別され、決済が最終確定かどうかも報告されます。`settled` が `true` になるまでは、請求照合に `cost` を使用しないでください。タスクレコードは会計台帳ではなく、運用上の参照データです。照合や長期保存のためには、**Developer → Activities → Usage** で利用できる請求レコードと CSV エクスポートを使用してください。

## コスト管理の実践 {#cost-control-practices}

- 新しいワークロードを開始する前に、現在の model card を取得する。
- `capability_tags`、`supported_modes`、`unified_schema` を確認する。より安価な代替手段は、必要な入力および出力の挙動をサポートしている場合にのみ有用です。
- 不要なプロンプトコンテキストを制限し、選択したモデルが対応している場合は適切な出力トークン上限を設定する。
- キャッシュはモデル固有として扱う。プロバイダー全体の割引を前提にせず、model card と返却された usage フィールドを確認する。
- 非同期の `/v1/run` 作業では、返された不透明な run ID を記録し、`GET /v1/run/{id}` は status が `pending` または `running` の間だけポーリングする。task ID は task-cost lookup にのみ記録する。
- 組織向けに Console で公開されている支出管理機能を使用する。

## 支払いエラー {#payment-errors}

API 操作は、組織がリクエストを支払えない場合に HTTP `402` を返すことがあります。エラーエンベロープは API の互換性面によって異なるため、1 つのメッセージ文字列に一致させるのではなく、HTTP ステータスと文書化されたエラーオブジェクトを処理してください。Console で請求を解決した後は、操作の冪等性と回復ルールに従って再試行してください。

動画の送信も、開始前に見積もりコストと照合されます。`$10` 以上の単一チャージによりアカウントレベルが上がり、同時に実行できるタスク数と 1 分あたりのリクエスト数が増えます。[Concurrency limits](/guides/concurrency-limits) と [Rate limits](/guides/rate-limiting) を参照してください。

現在の公開契約については、[Models and Pricing](/for-agents/models)、[Task Cost](/api-reference/tasks/cost)、および
[Errors](/api-reference/errors) を参照してください。
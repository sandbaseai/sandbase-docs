---
i18nSource: 9b70935eb68b9dc1
title: 料金と利用状況
description: 最新のモデル料金を確認し、タスクのコストを把握して、SandBase の請求を安全に管理します。
---

# 料金と利用状況 {#pricing-and-usage}

SandBase は従量課金制です。モデルの提供状況、料金の計算式、キャッシュ倍率、機能ごとの料金はそれぞれ独立して変更されることがあるため、連携するシステムでは、コピーした料金表に頼らず最新のメタデータを読み取ってください。

## 日次の無料 API 呼び出し {#daily-free-api-calls}

各組織には、UTC の 1 日あたり 100 回の無料データ API 呼び出し（検索、ソーシャル、スクレイピング、EC、金融）が付与されます。この無料枠は、対象となるすべてのデータ API と組織のすべてのキーで共有され、00:00 UTC にリセットされます。LLM とメディアモデルは対象外です。データ API の一部も対象外で、料金が高いものや計算式で課金されるもの（一部のバッチエンドポイント、crawl エンドポイント、Xiaohongshu PGY、Douyin Xingtu の `kol-*` ルートなど）は、最初の呼び出しから課金されます。ツールが対象かどうかは `sandbase_inspect` で確認できます。対象ツールには `pricing.free_quota` があり、これがないツールは常に課金されます。

- 無料枠内の呼び出しは課金されず、残高が 0 の組織でも利用できます。
- 100 回を超えた後も対象の呼び出しは引き続き利用でき、ツールに表示される価格で 1 回ごとに課金されます。無料枠を使い切ったことを理由に拒否されたり、レート制限されたりすることはありません。
- 未使用の呼び出しは翌日に繰り越されません。

[SandBase MCP ツール](/setup/) では、`sandbase_inspect` が対象ツールに `pricing.free_quota`（`daily_limit`、`scope`、`resets`）を表示します。`sandbase_account` は本日の無料枠を `free_api_quota` として返し、`daily_limit`、`used_today`、`remaining`、`resets_at` を含みます。件数を一時的に取得できない場合、`used_today` と `remaining` は省略されます。実行の精算が完了すると、`sandbase_run` と `sandbase_run_get` は `free_quota_status` を返します。値は `free`（無料枠でカバーされた）、`overage`（無料枠を使い切った後に課金された）、`degraded`（無料枠の件数を取得できなかったため課金されなかった）のいずれかです。

## Console で請求を管理する {#manage-billing-in-the-console}

**Developer → Billing** を使用して、残高の確認、クレジットの購入、自動チャージの設定、クーポンの引き換え、組織で利用可能な請求設定の管理を行います。組織レベルのリクエスト数、トークン数、コストの概要は **Developer → Activities → Usage** で確認できます。

::: info 公開 API の境界
残高、チャージ、請求エクスポート、組織全体の利用状況エンドポイントは、現時点ではサポート対象の公開 API には含まれていません。Console のネットワークリクエストを自動化したり、内部の Console ルートに依存したりしないでください。
:::

## 現在のモデル料金を確認する {#read-current-model-pricing}

まず、有効なモデルを見つけます。

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

次に、そのモデルの model card 全体を取得します。

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

一覧エンドポイントはモデルの検索用に最適化されており、トークン、キャッシュ、推論の詳細な料金は意図的に省略されています。選択したモデルの詳細な料金は、詳細レスポンス内の `model_card` から確認してください。すべての LLM、メディアモデル、埋め込みモデル、または API 機能に適用される共通の式はありません。

## 1 つのタスクの記録済みコストを確認する {#check-one-task-s-recorded-cost}

処理がタスク ID を返した場合は、その精算レコードを照会します。

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

レスポンスでは、現在の `cost` と `estimated_cost` が区別され、精算が確定済みかどうかも示されます。`settled` が `true` になるまでは、請求照合に `cost` を使用しないでください。タスクレコードは会計台帳ではなく、運用上の参照データです。照合や長期保存のためには、**Developer → Activities → Usage** で利用できる請求レコードと CSV エクスポートを使用してください。

## コスト管理の実践 {#cost-control-practices}

- 新しいワークロードを開始する前に、現在の model card を取得する。
- `capability_tags`、`supported_modes`、`unified_schema` を確認する。より安価な代替手段は、必要な入力および出力の挙動をサポートしている場合にのみ有用です。
- 不要なプロンプトコンテキストを制限し、選択したモデルが対応している場合は適切な出力トークン上限を設定する。
- キャッシュはモデル固有として扱う。プロバイダー全体の割引を前提にせず、model card と返却された usage フィールドを確認する。
- 非同期の `/v1/run` 作業では、返された不透明な run ID を記録し、`GET /v1/run/{id}` は ステータスが `pending` または `running` の間だけポーリングする。タスク ID はタスクコストの照会のためにのみ記録する。
- 組織向けに Console で公開されている支出管理機能を使用する。

## 支払いエラー {#payment-errors}

API 操作は、組織がリクエストを支払えない場合に HTTP `402` を返すことがあります。エラーエンベロープは API の互換性レイヤーによって異なるため、1 つのメッセージ文字列に一致させるのではなく、HTTP ステータスと文書化されたエラーオブジェクトを処理してください。Console で課金の問題を解決した後は、操作の冪等性と回復ルールに従って再試行してください。

動画の送信も、開始前に見積もりコストと照合されます。1 回で 10 ドル以上チャージするとアカウントレベルが上がり、同時に実行できるタスク数と 1 分あたりのリクエスト数が増えます。[同時実行数の上限](/guides/concurrency-limits) と [レート制限](/guides/rate-limiting) を参照してください。

現在の公開仕様については、[モデルと料金](/for-agents/models)、[タスクのコスト](/api-reference/tasks/cost)、[エラー](/api-reference/errors) を参照してください。

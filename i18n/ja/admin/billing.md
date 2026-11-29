---
i18nSource: a10fbae3778d48b2
title: 請求とクレジット
description: SandBase 組織の残高を確認し、Stripe または Airwallex でクレジットを購入し、自動チャージを設定し、クーポンを利用し、API キーの支出制御を理解します。
---

# 請求とクレジット {#billing-and-credits}

このページでは、[SandBase Console](https://www.sandbase.ai/console) における請求管理について説明します。料金とコスト最適化については、[Pricing](/guides/billing) を参照してください。

SandBase は、サポートされているワークロードに対して組織の残高から請求します。現在の価格、オファー、決済プロバイダー、
最低チャージ額、地域ごとの提供状況は Console に表示され、このガイドとは独立して変更される場合があります。

## 残高 {#balance}

[Developer → Billing](https://www.sandbase.ai/console/billing) を開きます。**Credits** ページには、アクティブな組織の次の情報が表示されます。

| 項目 | 意味 |
|------|------|
| **利用可能残高** | Models と APIs 全体で使用可能な残高 |
| **クレジット上限** | ワークスペースの支出許容量 |
| **現在のレベル** | アカウントのティア。これにより [concurrency](/guides/concurrency-limits) と、1分あたりの [rate limits](/guides/rate-limiting) が決まります |

同じ残高は、Console Dashboard の **Balance** カードおよびサインイン時のサイトヘッダーにも表示されます。
プロモーションやチェックアウト条件の正確な情報源として Console を扱ってください。内部ネットワークリクエストを自動化しないでください。

## クレジットを購入する {#buy-credits}

1. [Billing](https://www.sandbase.ai/console/billing) を開き、**Credits go to** に資金を追加したいワークスペースが表示されていることを確認します。
2. **Buy credits** の下で、あらかじめ用意された金額を選ぶか、USD で **Custom amount** を入力します。最低チャージ額はページに表示されます。
3. 複数の **Payment provider** が提供されている場合は、**Stripe**（グローバルなカードとウォレット）または **Airwallex**（カードとローカル決済手段）を選択します。
4. プレビューで **Pay**、**Bonus**、**Receive** を確認し、**Continue with Stripe**（または選択したプロバイダー）を選択して、ホストされたチェックアウトを完了します。
5. コストに敏感なワークロードを開始する前に、**Credit transactions** で更新後の残高を確認します。

SandBase はカード情報を保存しません。決済ページはプロバイダー側でホストされます。

### 初回チャージボーナス {#first-top-up-bonus}

アカウントとワークスペースが一度もチャージされていない場合、**Current offers** に初回チャージボーナスが表示されます。ページには
ボーナス率と上限が記載されています。ボーナスはアカウントごと、ワークスペースごとにそれぞれ 1 回適用され、返金時にはボーナスも
按分して返還されます。ボーナスは **Credit transactions** に独立した行として表示されます。

## 自動チャージ {#auto-top-up}

**Auto Top-up** は、残高がしきい値を下回ると保存済みカードで残高を補充します。現在は Stripe
のみをサポートしており、ワークスペースのオーナーと管理者のみが管理できます。

1. **Payment cards** の下で **Add Card** を選択し、Stripe にカードを保存します。
2. **Turn on auto top-up** を選択し、**When balance goes below**、**Top-up amount**、任意の **Monthly limit**、およびカードを設定します。
3. **I authorize these automatic charges** にチェックを入れて確認します。

月間上限に達すると、自動チャージはその暦月（UTC）の残りの期間は停止します。自動請求は
**Credit transactions** に `Auto top-up · Stripe` のチャネルで表示されます。

## クーポンを利用する {#redeem-a-coupon}

**Redeem a coupon** の下に **Coupon code** を入力し、**Redeem credit** を選択します。クーポンはアクティブな
ワークスペースにのみ適用されるため、まず選択中の組織を確認してください。

## 支出制御 {#spending-controls}

| 制御 | 範囲 | 動作 |
|------|------|------|
| 組織の資金境界 | 組織全体 | 利用可能残高に、設定済みのクレジット上限を加えたもの。資金不足のリクエストは HTTP 402 を返す場合があります |
| キーごとの支出上限 | API key ごと | 任意のキー単位上限。組織残高を上限とします |
| 自動チャージの月間上限 | 組織全体 | 暦月ごとの自動請求額を上限化します（UTC） |

キーごとの支出上限を設定するには、[API Keys](/getting-started/api-keys) を参照してください。

## アクティビティと分析 {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) には 2 つのタブがあります。

- **Request History** には、API key、model、status、latency、cost 付きで個々のリクエストが一覧表示されます。
- **Usage** には、7 日間または 30 日間のリクエスト数とコスト、**Model APIs by Archived Spend**、および **Billing Records** が表示されます。どちらの表にも **Export CSV** があります。billing-records のエクスポートには **Free Quota** 列が含まれ、日次の無料枠でカバーされた呼び出しを示します。

[Developer → Analysis](https://www.sandbase.ai/console/analytics) では、直近 7 日間または 30 日間の完全な UTC 日について、**Overview**、**Cost analysis**、および
**Health diagnostics** が追加されます。

公開価格とタスクコスト契約については、[Pricing and Usage](/guides/billing) および
[Get Task Cost](/api-reference/tasks/cost) を参照してください。
---
i18nSource: a10fbae3778d48b2
title: 帳單與點數
description: 查看 SandBase 組織餘額、透過 Stripe 或 Airwallex 購買點數、設定自動加值、兌換優惠券，並了解 API key 支出控管。
---

# 計費與點數 {#billing-and-credits}

本頁說明 [SandBase Console](https://www.sandbase.ai/console) 中的計費管理。關於費率與成本最佳化，請參閱 [Pricing](/guides/billing)。

SandBase 會從組織餘額中向受支援的工作負載收費。當前價格、優惠、付款供應商、
最低加值金額與區域可用性會顯示在 Console 中，且可能獨立於本指南變更。

## 餘額 {#balance}

開啟 [Developer → Billing](https://www.sandbase.ai/console/billing)。**Credits** 頁面會顯示目前啟用組織的：

| 項目 | 含義 |
|------|------|
| **可用餘額** | 可立即用於 Models 和 APIs |
| **信用額度** | 工作區的支出上限 |
| **目前等級** | 帳戶層級，決定其 [concurrency](/guides/concurrency-limits) 與每分鐘 [rate limits](/guides/rate-limiting) |

當您登入時，相同的餘額也會顯示在 Console Dashboard 的 **Balance** 卡片以及網站頁首中。
請將 Console 視為促銷與結帳條款的唯一依據；不要自動化其內部網路請求。

## 購買點數 {#buy-credits}

1. 開啟 [Billing](https://www.sandbase.ai/console/billing) 並確認 **Credits go to** 顯示您要儲值的工作區。
2. 在 **Buy credits** 下，選擇預設金額或輸入 USD 的 **Custom amount**。頁面會顯示最低加值金額。
3. 如果提供多個 **Payment provider**，請選擇 **Stripe**（全球信用卡與電子錢包）或 **Airwallex**（信用卡與在地付款方式）。
4. 在預覽中檢查 **Pay**、**Bonus** 與 **Receive**，然後選擇 **Continue with Stripe**（或您選擇的供應商）並完成託管結帳。
5. 在開始任何對成本敏感的工作負載前，先在 **Credit transactions** 下確認更新後的餘額。

SandBase 絕不會儲存卡片詳細資料；付款頁面由供應商託管。

### 首次加值獎勵 {#first-top-up-bonus}

當帳戶與工作區從未加值過時，**Current offers** 會顯示首次加值獎勵。頁面會說明
獎勵百分比及其上限。每個帳戶與每個工作區各可套用一次獎勵，退款時會按比例回收獎勵。
獎勵會以 **Credit transactions** 中獨立的一列顯示。

## 自動加值 {#auto-top-up}

**Auto Top-up** 會在餘額低於門檻時，使用已儲存的卡片補足餘額。目前僅支援 Stripe，
且只有工作區擁有者與管理員可以管理。

1. 在 **Payment cards** 下，選擇 **Add Card** 並在 Stripe 中儲存卡片。
2. 選擇 **Turn on auto top-up**，然後設定 **When balance goes below**、**Top-up amount**、可選的 **Monthly limit**，以及卡片。
3. 勾選 **I authorize these automatic charges** 並確認。

一旦達到每月上限，自動加值會在該日曆月剩餘期間內停止（UTC）。自動扣款
會以通道 `Auto top-up · Stripe` 顯示在 **Credit transactions** 中。

## 兌換優惠券 {#redeem-a-coupon}

在 **Redeem a coupon** 下輸入 **Coupon code**，然後選擇 **Redeem credit**。優惠券只會套用到目前
工作區，因此請先確認所選組織。

## 支出控制 {#spending-controls}

| 控制項 | 範圍 | 行為 |
|--------|------|------|
| 組織資金邊界 | 整個組織 | 可用餘額加上任何已設定的信用額度；未獲資金支援的請求可能回傳 HTTP 402 |
| 金鑰支出上限 | 每個 API key | 可選的每個金鑰上限，受組織餘額約束 |
| 自動加值每月上限 | 整個組織 | 以每個日曆月（UTC）為單位限制自動扣款 |

如需設定每個金鑰的支出上限，請參閱 [API Keys](/getting-started/api-keys)。

## 活動與分析 {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) 有兩個分頁：

- **Request History** 會列出個別請求，包含 API key、model、狀態、延遲與成本。
- **Usage** 會顯示 7 或 30 天內的請求與成本、**Model APIs by Archived Spend**，以及 **Billing Records**。兩個表格都提供 **Export CSV**。billing-records 匯出包含 **Free Quota** 欄位，用來標示由每日免費額度涵蓋的呼叫。

[Developer → Analysis](https://www.sandbase.ai/console/analytics) 會為最近 7 或 30 個完整的 UTC 日新增 **Overview**、**Cost analysis** 與
**Health diagnostics**。

關於公開價格與任務成本合約，請參閱 [Pricing and Usage](/guides/billing) 與
[Get Task Cost](/api-reference/tasks/cost)。
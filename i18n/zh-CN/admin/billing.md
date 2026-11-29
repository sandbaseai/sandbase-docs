---
i18nSource: a10fbae3778d48b2
title: 账单与积分
description: 查看 SandBase 组织余额，使用 Stripe 或 Airwallex 购买积分，设置自动充值，兑换优惠券，并了解 API key 消费控制。
---

# 账单和积分 {#billing-and-credits}

本页介绍 [SandBase Console](https://www.sandbase.ai/console) 中的账单管理。有关费率和成本优化，请参见 [定价](/guides/billing)。

SandBase 从组织余额中对受支持的工作负载进行计费。当前价格、优惠、支付提供商、
最低充值金额和地区可用性显示在 Console 中，可能会独立于本指南发生变化。

## 余额 {#balance}

打开 [Developer → Billing](https://www.sandbase.ai/console/billing)。**Credits** 页面显示当前活跃组织的：

| 项目 | 含义 |
|------|------|
| **可用余额** | 可在 Models 和 APIs 中直接使用 |
| **信用额度** | 工作区支出额度 |
| **当前等级** | 账户层级，决定其 [并发数](/guides/concurrency-limits) 和每分钟 [速率限制](/guides/rate-limiting) |

当你登录后，相同的余额也会显示在 Console Dashboard 的 **Balance** 卡片中以及站点页眉中。
请将 Console 视为促销和结账条款的事实来源；不要自动化其内部网络请求。

## 购买积分 {#buy-credits}

1. 打开 [Billing](https://www.sandbase.ai/console/billing)，并确认 **Credits go to** 显示的是你要充值的工作区。
2. 在 **Buy credits** 下，选择一个预设金额，或输入 USD 的 **Custom amount**。页面会显示最低充值金额。
3. 如果提供了多个 **Payment provider**，请选择 **Stripe**（全球银行卡和钱包）或 **Airwallex**（银行卡和本地支付方式）。
4. 在预览中查看 **Pay**、**Bonus** 和 **Receive**，然后选择 **Continue with Stripe**（或你选择的提供商）并完成托管结账。
5. 在开始对成本敏感的工作负载之前，先在 **Credit transactions** 下确认更新后的余额。

SandBase 从不存储卡片详情；支付页面由提供商托管。

### 首次充值奖励 {#first-top-up-bonus}

当账户和工作区从未充值过时，**Current offers** 会显示首次充值奖励。页面会说明
奖励百分比及其上限。每个账户和每个工作区各适用一次奖励，退款会按比例收回奖励。
该奖励会作为单独一行显示在 **Credit transactions** 中。

## 自动充值 {#auto-top-up}

**Auto Top-up** 会在余额低于阈值时使用已保存的卡片补充余额。它目前仅支持 Stripe，
且只有工作区所有者和管理员可以管理。

1. 在 **Payment cards** 下，选择 **Add Card** 并在 Stripe 中保存卡片。
2. 选择 **Turn on auto top-up**，然后设置 **When balance goes below**、**Top-up amount**、可选的 **Monthly limit**，以及卡片。
3. 勾选 **I authorize these automatic charges** 并确认。

一旦达到月度上限，自动充值将在该日历月剩余时间内停止（UTC）。自动扣款
会在 **Credit transactions** 中显示，渠道为 `Auto top-up · Stripe`。

## 兑换优惠券 {#redeem-a-coupon}

在 **Redeem a coupon** 下输入 **Coupon code**，然后选择 **Redeem credit**。优惠券仅适用于当前活跃
工作区，因此请先确认所选组织。

## 支出控制 {#spending-controls}

| 控制项 | 范围 | 行为 |
|--------|------|------|
| 组织资金边界 | 整个组织 | 可用余额加上任何已配置的信用额度；未获资金支持的请求可能返回 HTTP 402 |
| 密钥支出限额 | 每个 API key | 可选的每个 key 上限，受组织余额约束 |
| 自动充值月度上限 | 整个组织 | 限制每个日历月（UTC）的自动扣款总额 |

要设置每个 key 的支出限额，请参见 [API Keys](/getting-started/api-keys)。

## 活动和分析 {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) 有两个标签页：

- **Request History** 列出单个请求及其 API key、model、状态、延迟和成本。
- **Usage** 显示 7 天或 30 天内的请求和成本、**Model APIs by Archived Spend**，以及 **Billing Records**。两个表都提供 **Export CSV**。账单记录导出包含 **Free Quota** 列，用于标记由每日免费额度覆盖的调用。

[Developer → Analysis](https://www.sandbase.ai/console/analytics) 为最近 7 天或 30 个完整 UTC 日增加了 **Overview**、**Cost analysis** 和
**Health diagnostics**。

有关公开定价和任务成本合约，请参见 [Pricing and Usage](/guides/billing) 和
[Get Task Cost](/api-reference/tasks/cost)。
---
i18nSource: a10fbae3778d48b2
title: 결제 및 크레딧
description: SandBase 조직 잔액을 확인하고, Stripe 또는 Airwallex로 크레딧을 구매하고, 자동 충전을 설정하고, 쿠폰을 사용하고, API 키 지출 제어를 이해하세요.
---

# 청구 및 크레딧 {#billing-and-credits}

이 페이지는 [SandBase Console](https://www.sandbase.ai/console)에서의 청구 관리를 다룹니다. 요금 및 비용 최적화는 [Pricing](/guides/billing)을 참조하세요.

SandBase는 조직 잔액에서 지원되는 워크로드를 청구합니다. 현재 가격, 오퍼, 결제 제공업체,
최소 충전 금액, 지역별 제공 가능 여부는 Console에 표시되며 이 가이드와는 별개로 변경될 수 있습니다.

## 잔액 {#balance}

[Developer → Billing](https://www.sandbase.ai/console/billing)을 엽니다. **Credits** 페이지에는 활성 조직의 다음 항목이 표시됩니다:

| 항목 | 의미 |
|------|------|
| **Available balance** | Models와 APIs 전반에서 사용할 준비가 된 금액 |
| **Credit limit** | Workspace 지출 허용 한도 |
| **Current level** | 계정 등급으로, [concurrency](/guides/concurrency-limits) 및 분당 [rate limits](/guides/rate-limiting)를 설정함 |

같은 잔액은 Console Dashboard의 **Balance** 카드와, 로그인한 경우 사이트 헤더에도 표시됩니다.
프로모션과 결제 조건의 진실한 원본은 Console로 간주하세요. 내부 네트워크 요청을 자동화하지 마세요.

## 크레딧 구매 {#buy-credits}

1. [Billing](https://www.sandbase.ai/console/billing)을 열고 **Credits go to**에 원하는 워크스페이스가 표시되는지 확인합니다.
2. **Buy credits** 아래에서 미리 설정된 금액을 선택하거나 USD로 **Custom amount**를 입력합니다. 최소 충전 금액은 페이지에 표시됩니다.
3. **Payment provider**가 둘 이상 제공되면 **Stripe**(전 세계 카드 및 지갑) 또는 **Airwallex**(카드 및 현지 결제 수단) 중 하나를 선택합니다.
4. 미리보기에서 **Pay**, **Bonus**, **Receive**를 검토한 다음 **Continue with Stripe**(또는 선택한 제공업체) 를 선택하고 호스팅된 결제를 완료합니다.
5. 비용 민감한 워크로드를 시작하기 전에 **Credit transactions**에서 업데이트된 잔액을 확인합니다.

SandBase는 카드 세부 정보를 절대 저장하지 않으며, 결제 페이지는 제공업체가 호스팅합니다.

### 첫 충전 보너스 {#first-top-up-bonus}

계정과 워크스페이스가 한 번도 충전된 적이 없으면 **Current offers**에 첫 충전 보너스가 표시됩니다. 페이지에는
보너스 비율과 상한이 명시됩니다. 보너스는 계정당 한 번, 워크스페이스당 한 번 적용되며, 환불 시 보너스도
비례하여 회수됩니다. 보너스는 **Credit transactions**에서 별도 행으로 표시됩니다.

## 자동 충전 {#auto-top-up}

**Auto Top-up**은 저장된 카드로 잔액이 임계값 아래로 떨어질 때 자동으로 충전합니다. 현재는 Stripe만 지원하며,
워크스페이스 소유자와 관리자만 관리할 수 있습니다.

1. **Payment cards** 아래에서 **Add Card**를 선택하고 Stripe에 카드를 저장합니다.
2. **Turn on auto top-up**을 선택한 다음 **When balance goes below**, **Top-up amount**, 선택 사항인 **Monthly limit**, 그리고 카드를 설정합니다.
3. **I authorize these automatic charges**를 체크하고 확인합니다.

월간 한도에 도달하면 자동 충전은 해당 달의 나머지 기간(UTC) 동안 중지됩니다. 자동 청구는
채널 `Auto top-up · Stripe`와 함께 **Credit transactions**에 표시됩니다.

## 쿠폰 사용 {#redeem-a-coupon}

**Redeem a coupon** 아래에 **Coupon code**를 입력한 다음 **Redeem credit**를 선택합니다. 쿠폰은 활성
워크스페이스에만 적용되므로, 먼저 선택된 조직을 확인하세요.

## 지출 제어 {#spending-controls}

| 제어 | 범위 | 동작 |
|------|------|------|
| Organization funding boundary | 전체 org | 사용 가능한 잔액과 구성된 credit limit을 합친 범위; 자금이 부족한 요청은 HTTP 402를 반환할 수 있음 |
| Key spending limit | API key별 | 선택 사항인 key별 상한으로, org 잔액에 의해 제한됨 |
| Auto top-up monthly limit | 전체 org | 달력 월(UTC) 기준 자동 청구를 제한함 |

API key별 지출 한도를 설정하려면 [API Keys](/getting-started/api-keys)를 참조하세요.

## 활동 및 분석 {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities)에는 두 개의 탭이 있습니다:

- **Request History**는 API key, model, status, latency, cost와 함께 개별 요청을 나열합니다.
- **Usage**는 7일 또는 30일 동안의 요청 및 비용, **Model APIs by Archived Spend**, **Billing Records**를 보여줍니다. 두 표 모두 **Export CSV**를 제공합니다. billing-records 내보내기에는 일일 무료 할당량으로 처리된 호출을 표시하는 **Free Quota** 열이 포함됩니다.

[Developer → Analysis](https://www.sandbase.ai/console/analytics)에는 최근 7일 또는 30일의 완전한 UTC 일수를 기준으로 **Overview**, **Cost analysis**, **Health diagnostics**가 추가됩니다.

공개 가격 및 task-cost 계약은 [Pricing and Usage](/guides/billing)와
[Get Task Cost](/api-reference/tasks/cost)를 참조하세요.
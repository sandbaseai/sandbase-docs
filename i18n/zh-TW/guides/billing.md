---
i18nSource: 9b70935eb68b9dc1
title: 定價與用量
description: 查看目前模型定價、檢視任務成本，並安全管理 SandBase 帳單。
---

# 定價與用量 {#pricing-and-usage}

SandBase 採用隨用隨付計費。模型可用性、價格公式、快取倍率，以及特定能力的
費用都可能獨立變動，因此整合應讀取即時中繼資料，而不是依賴複製下來的價格
表。

## 每日免費 API 呼叫 {#daily-free-api-calls}

每個組織在每個 UTC 日可獲得 100 次免費資料 API 呼叫（搜尋、社群、爬取、電子商務、金融）。此
額度由所有符合資格的資料 API 與該組織的所有金鑰共用，並在 UTC 00:00 重設。LLM 與
媒體模型不符合資格。有些資料 API 也不符合資格：較昂貴或按公式計價的項目，例如某些
批次端點、爬取端點、小紅書 PGY，以及抖音星圖 `kol-*` 路由，會從第一次呼叫起就計費。
若要檢查某個工具，請執行 `sandbase_inspect`：符合資格的工具會帶有 `pricing.free_quota`，而沒有
此欄位的工具一律會計費。

- 額度內的呼叫不會收費，即使組織餘額為零也仍可使用。
- 超過第 100 次之後，符合資格的呼叫仍可正常運作，並依工具顯示的價格按次計費。它們不會因為
  額度用盡而被拒絕或限流。
- 未使用的呼叫不會累積到隔天。

在 [SandBase MCP 工具](/setup/) 中，`sandbase_inspect` 會以 `pricing.free_quota`
（`daily_limit`、`scope`、`resets`）標記符合資格的工具。`sandbase_account` 會以
`free_api_quota` 回傳今日額度，並包含 `daily_limit`、`used_today`、`remaining` 與 `resets_at`；當計數
暫時不可用時，`used_today` 和 `remaining` 會省略。執行結算後，`sandbase_run` 與 `sandbase_run_get`
會回報 `free_quota_status`：
`free`（由額度涵蓋）、`overage`（在額度用盡後計費），或 `degraded`（因額度計數不可用而未收費）。

## 在 Console 中管理計費 {#manage-billing-in-the-console}

使用 **Developer → Billing** 檢視餘額、購買點數、設定自動加值、兌換優惠券，並管理組織可用的計費設定。開啟
**Developer → Activities → Usage** 以查看組織層級的請求、token 與成本摘要。

::: info 公開 API 邊界
餘額、加值、計費匯出，以及組織範圍用量端點目前不屬於受支援的公開 API。請勿自動化 Console 網路請求，也不要依賴內部 Console 路由。
:::

## 讀取目前模型定價 {#read-current-model-pricing}

先找出一個已啟用的模型：

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

接著請求其完整 model card：

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

列表端點是為了探索而最佳化，刻意省略了詳細的 token、快取與推理價格。
請從詳細回應中的 `model_card` 讀取所選模型的詳細定價。沒有一個通用公式
適用於每一個 LLM、媒體模型、embedding model 或 API 能力。

## 檢查單一任務的記錄成本 {#check-one-task-s-recorded-cost}

當某個操作回傳 task ID 時，查詢其結算記錄：

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

回應會區分目前的 `cost` 與 `estimated_cost`，並回報結算是否已完成。請在 `settled` 為 `true` 之前，
不要將 `cost` 用於帳務對帳。Task 記錄屬於作業查詢資料，而不是會計總帳。請使用 **Developer → Activities → Usage**
下可用的計費記錄與 CSV 匯出進行對帳與長期留存。

## 成本控制做法 {#cost-control-practices}

- 在啟動新的工作負載前，先解析目前的 model card。
- 檢查 `capability_tags`、`supported_modes` 與 `unified_schema`；較便宜的替代方案只有在它們
  支援所需的輸入與輸出行為時才有用。
- 限制不必要的 prompt context，並在所選模型支援時設定適當的輸出 token 上限。
- 將快取視為模型特定行為。請檢查 model card 與回傳的用量欄位，不要假設整個供應商都適用同一種
  折扣。
- 只為 task-cost 查詢記錄 task ID；對於非同步的 `/v1/run` 工作，請記錄回傳的不透明 run ID，並且只在狀態為 `pending` 或 `running` 時輪詢 `GET /v1/run/{id}`。
- 使用 Console 中提供給組織的支出控制功能。

## 付款錯誤 {#payment-errors}

當組織無法為請求提供資金時，API 操作可能會回傳 HTTP `402`。不同 API 相容性介面的錯誤封裝格式不一，因此請處理 HTTP 狀態碼與文件化的錯誤物件，而不是比對某個特定訊息字串。於 Console 中完成計費問題後，請依照該操作的冪等性與復原規則重試。

影片提交在開始前也會先檢查其預估成本。單次加值 $10 以上
會提高你的帳戶等級，讓更多任務能同時執行，且每分鐘可處理更多請求。請參閱
[Concurrency limits](/guides/concurrency-limits) 與 [Rate limits](/guides/rate-limiting)。

請參閱 [Models and Pricing](/for-agents/models)、[Task Cost](/api-reference/tasks/cost)，以及
[Errors](/api-reference/errors) 以取得目前的公開合約。
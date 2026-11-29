---
i18nSource: 71b2b38016497f33
title: API 錯誤
description: 依 HTTP 狀態、端點類別、文件化的回應格式與重試安全性來處理 SandBase API 錯誤。
---

# API 錯誤 {#api-errors}

SandBase 使用標準 HTTP 狀態碼，但不會提供單一通用的錯誤本文。請先依 HTTP 狀態分支處理，再解析你所呼叫端點文件中所定義的回應結構。不要假設每個錯誤都一定包含 `code`、`param`、`message` 或 `request_id`。

## 回應結構 {#response-shapes}

核心中介軟體與部分 `/v1/*` 端點會回傳扁平的錯誤：

```json
{"error":"organization rate limit exceeded"}
```

Agents 平台資源（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、`/v1/skills*`）會回傳具有穩定 `code` 的 OpenAI 風格物件。請參閱 [Agents 平台錯誤](#agents-platform-errors)：

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API（`/events/webhooks*`）會回傳 `{"code":<http status>,"message":"..."}`。請參閱 [Webhooks](/api-reference/webhooks#authentication-and-errors)。

相容 OpenAI 的端點會保留 OpenAI 相容的包裝結構。`POST /v1/messages` 會保留 Anthropic 相容的包裝結構：

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

請使用 [OpenAPI 規格](/openapi.yaml) 來查看公開操作的確切狀態碼與結構。

## HTTP 狀態處理 {#http-status-handling}

| 狀態 | 一般含義 | 用戶端動作 |
|---|---|---|
| `400` | 輸入無效或不支援的參數 | 依據端點與所選模型結構修正請求。 |
| `401` | 憑證缺失、無效、已撤銷或已過期 | 取代或輪替憑證；不要在未變更的情況下重試。 |
| `402` | 無法為請求提供資金，或已達到支出上限 | 在重試前先解決餘額或金鑰限制。 |
| `403` | 憑證缺少權限，或相容性端點將支出失敗對應為 403 | 檢查端點特定的包裝結構，並使用已授權的金鑰。 |
| `404` | 模型或資源對呼叫者不可用 | 驗證目前的模型 ID 或資源 ID。 |
| `409` | 資源狀態衝突 | 在判斷是否可安全重試前，先讀取最新狀態。 |
| `422` | 語意上無效的資源輸入 | 修正文件所定義的欄位值。 |
| `429` | 組織每分鐘請求限制或並行限制 | 在操作可安全重複時，以有上限的退避與抖動重試。 |
| `500`, `502`, `503`, `504` | SandBase 或上游故障 | 只有在操作可安全重複時才重試。 |

並非每個端點都會在此表中記錄所有狀態。該操作的 OpenAPI 回應對應表才是權威來源。

## 驗證錯誤 {#authentication-errors}

文件中記載的驗證訊息包括：

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

在範圍外使用的 scoped key 會回傳 `403`，並改為巢狀本文：`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents 平台資源會在其自己的包裝結構中回傳相同的 `code`。

標準端點請使用 `Authorization: Bearer $SANDBASE_API_KEY`。`POST /v1/messages` 也接受 `x-api-key`；協定相容的 Google 端點會記錄其自身支援的金鑰標頭。

已撤銷的金鑰無法重新啟用。請建立替代金鑰、更新使用中的應用程式、驗證其可用性，然後移除所有仍指向舊金鑰的參照。

## 速率限制 {#rate-limits}

`organization rate limit exceeded`（`429`）表示你的組織已達到其 LLM 每分鐘請求上限，而所有 API 金鑰共用此上限。預設值取決於你的帳戶等級；若 SandBase 已為你的組織設定限制，則以該限制為準。圖片與免費模型（`:free`）請求有各自的每分鐘限制；其 `429` 訊息會以 `Image rate limit reached` 或 `Free model rate limit reached` 開頭，並標示限制值與可提高限制的加值金額。協定相容端點會在其自己的包裝結構中回傳這些錯誤。請參閱 [速率限制](/guides/rate-limiting#default-limits-by-account-level) 了解數值。

如果回應包含 `Retry-After`，請遵守其指示。否則請使用帶抖動的有上限指數退避。請參閱 [速率限制](/guides/rate-limiting) 了解請求平滑化模式。

任務提交還有兩項額外檢查。`organization concurrency limit exceeded`（`429`）表示你的組織目前進行中的任務數已達帳戶等級所允許的上限；當執行中的任務完成時就會解除。Bronze 與 Silver 等級時，它適用於 `POST /v1/run` 與 `/v1/api/*` 上的所有模型類型，以及其他端點上的影片提交。Gold 與 Platinum 等級時，只計入影片任務。`insufficient credit for estimated video cost`（`402`）表示預估成本高於你的餘額加上信用額度；請先加值再重試。請參閱 [並行限制](/guides/concurrency-limits)。

## 重試安全性 {#retry-safety}

請依下列決策順序處理：

1. 判斷該操作是否已產生外部可見的效果。
2. 不要重試未變更的 `400`、`401`、`402`、`403`、`404` 或 `422` 請求。
3. 對於 `409`，請先讀取目前的資源狀態再重試。
4. 只對 `429` 與暫時性的 `5xx` 回應進行少量且有上限的重試。
5. 在重複建立、觸發、上傳或外部動作請求之前，請確認該操作具備冪等性，或你的應用程式能夠協調重複項目。

合適的延遲為：

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Agents 平台錯誤 {#agents-platform-errors}

Agents、Sessions、Skills、MCP 連線與 Secrets 會回傳同一種封裝。對於大多數代碼，`message` 是固定且安全的句子；`invalid_request` 可能會帶有簡短說明，例如不支援哪種輸入形狀或選項。請根據 `code` 分支處理，而不是根據 `message`。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` 在 401 時為 `authentication_error`，在 5xx 時為 `server_error`，其他情況則為 `invalid_request_error`。

| HTTP | `code` | 意義 | 處理方式 |
|---|---|---|---|
| 400 | `invalid_request` | 格式錯誤或未知欄位、驗證失敗，或不支援的選項 | 修正請求；不要在未變更的情況下重試 |
| 400 | `skill_not_found` | 參照的 Skill 或版本不存在 | 修正 Agent 的 `skills` |
| 401 | `unauthorized` | 缺少、無效或衝突的 API key 標頭 | 檢查 `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | key 的支出上限或組織餘額已用盡 | 加值或提高上限 |
| 403 | `insufficient_scope` | 該 key 有範圍限制，無法使用 Agents 資源 | 使用由 Console 建立的標準 key |
| 403 | `org_disabled` | 該組織不允許執行 Agents | 聯絡支援 |
| 404 | `not_found` | 該資源不存在於你的組織中 | 檢查 ID |
| 409 | `conflict` | 過期的 `row_version`、不允許此變更的狀態，或以不同 body 重複使用的 `Idempotency-Key` | 重新讀取資源，然後再決定 |
| 409 | `session_input_pending` | 較早的輸入仍在傳送中 | 等待；不要用新的 key 重新送出 |
| 409 | `session_input_expired` | 輸入接收已過期 | 再次送出前先檢查歷史紀錄 |
| 409 | `session_environment_unavailable` | 執行環境不可用 | 等待或建立新的 Session |
| 413 | `request_too_large` | 請求 body，或由其凍結的 Session 設定，超過大小限制 | 送出較小的 body；不要在未變更的情況下重試 |
| 429 | `quota_exceeded` | Agents 配額已超過 | 稍後重試 |
| 502 | `executor_rejected`, `executor_contract_error` | 執行層拒絕了請求或回應異常 | 檢查 Agent 設定，然後重試 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 相依服務暫時不可用 | 使用退避機制並搭配相同的 `Idempotency-Key` 重試 |

`skill_runtime_incompatible` 也可能出現；它會以 503 回傳，訊息為 `internal error`。

## 串流失敗 {#streaming-failures}

串流開始後，錯誤可能會以該協定的串流格式到達，而不是作為新的 HTTP 回應。請將串流視為不完整，保留應用程式需要的任何部分輸出，並且只在重新產生請求是安全的情況下才重試。不要假設每個提供者都會送出相同的終止事件或完成原因。

## 操作除錯 {#operational-debugging}

記錄端點、HTTP 狀態、選取的模型或資源 ID、時間戳記，以及伺服器回傳的任何安全請求識別碼。絕不要記錄授權標頭、API keys、憑證值，或敏感的提示內容。

使用 [Developer → Activities](https://www.sandbase.ai/console/activities) 來檢視組織的請求歷史。回報持續性失敗時，請包含已去識別化的請求中繼資料，以及最小可重現請求。

## 另請參閱 {#see-also}

- [驗證](/api-reference/authentication)
- [錯誤與重試](/guides/error-handling)
- [速率限制](/guides/rate-limiting)
- [AI 可讀錯誤指南](/for-agents/errors)
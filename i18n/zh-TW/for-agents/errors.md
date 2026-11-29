---
i18nSource: 5a1c3cd4c6fe37bc
title: AI 可讀錯誤指南
description: 依端點家族、HTTP 狀態、重試安全性與文件化回應格式來處理 SandBase API 錯誤。
---

# AI 用戶端的錯誤處理 {#error-handling-for-ai-clients}

SandBase 不提供單一通用的錯誤結構。請先依 HTTP 狀態分支處理，再解析該端點家族文件所定義的回應格式。
不要假設每個回應都包含 `code`、`param`、`request_id`，或特定的訊息字串。

## 公開回應格式 {#public-response-shapes}

核心 `/v1/*` 中介層以及部分模型或資源端點會回傳扁平式錯誤：

```json
{"error":"organization rate limit exceeded"}
```

Agents 平台資源（`/v1/agents*`、`/v1/mcp-connections*`、`/v1/secrets*`、
`/v1/skills*`）會回傳具有穩定 `code` 的 OpenAI 風格物件。請參閱 [Agents 平台錯誤](#agents-platform-errors)：

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

相容 OpenAI 的閘道會保留相容 OpenAI 的封套。`POST /v1/messages` 會保留
相容 Anthropic 的封套：

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## HTTP 狀態處理 {#http-status-handling}

| 狀態 | 含義 | 用戶端動作 |
|---|---|---|
| `400` | 輸入無效或參數不支援 | 使用所選端點與模型結構描述修正請求。 |
| `401` | 憑證缺失、無效、已撤銷或已過期 | 取代或輪替憑證；不要在不變更的情況下重試。 |
| `402` | 無法為請求提供資金，或已達到支出上限 | 在重試前先解決計費或金鑰限制。 |
| `403` | 憑證缺少權限，或相容性介面將支出失敗對應為 403 | 檢查文件中的封套並使用已授權的金鑰。 |
| `404` | 找不到模型或資源 | 驗證目前的模型名稱或資源 ID。 |
| `409` | 資源狀態衝突 | 在判斷是否可安全重試前，先讀取最新的資源狀態。 |
| `429` | 組織每分鐘請求限制或並行限制 | 使用有上限的指數退避與抖動重試。 |
| `500`, `502`, `503`, `504` | SandBase 或上游暫時性失敗 | 只有在操作可安全重複時才重試。 |

## 驗證與速率限制訊息 {#authentication-and-rate-limit-messages}

文件中記載的驗證訊息包括：

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

在其範圍外使用的範圍限定金鑰會回傳 `403`，並改為巢狀主體：`{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`。Agents 平台資源會在其自己的封套中回傳相同的 `code`。

LLM 速率限制訊息為 `organization rate limit exceeded`（該組織的每分鐘請求限制，由其所有 API 金鑰共用）。圖片與免費模型（`:free`）限制會回傳一則訊息，說明限制名稱以及可提高該限制的加值。`429` 回應目前不包含 `Retry-After` 或 `X-RateLimit-*` 標頭。預設值取決於帳戶層級；請參閱 [速率限制](/guides/rate-limiting#default-limits-by-account-level) 與
[並行限制](/guides/concurrency-limits#default-limits)。

## 模型與資源查詢 {#model-and-resource-lookup}

使用 `GET /v1/models` 來探索已啟用的模型 ID，並使用 `GET /v1/models/{id_or_name}` 在執行前檢查模型。將資源 ID 視為不透明值，並透過相關的 list 或 get 操作加以驗證。不要根據 ID 前綴建構不同的輪詢 URL。

## 重試演算法 {#retry-algorithm}

使用有上限的指數退避與抖動：

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

請套用以下規則：

- 在客戶端計算延遲後重試 `429`；
- 只對暫時性的 `5xx` 回應重試少量且有上限的次數；
- 不要重試未變更的 `400`、`401`、`402`、`403` 或 `404` 請求；
- 在重複任何建立、觸發或外部動作請求之前，先檢查冪等性；
- 當串流失敗時保留部分輸出，並判斷是否可安全繼續或重新開始；
- 將最終 HTTP 狀態與已清理的端點特定錯誤回傳給呼叫端。

## Agents 平台錯誤 {#agents-platform-errors}

Agents、Sessions、Skills、MCP connections 與 Secrets 會回傳同一種封套。對於大多數代碼，`message` 是固定且安全的句子；`invalid_request` 可能會帶有簡短說明，例如哪種輸入格式或選項不支援。請依 `code` 分支處理，而不是依 `message`。

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` 在 401 時為 `authentication_error`，在 5xx 時為 `server_error`，其他情況則為 `invalid_request_error`。

| HTTP | `code` | 含義 | 要做什麼 |
|---|---|---|---|
| 400 | `invalid_request` | 欄位格式錯誤或未知、驗證失敗，或不支援的選項 | 修正請求；不要在不變更的情況下重試 |
| 400 | `skill_not_found` | 參照的 Skill 或版本不可用 | 修正 Agent 的 `skills` |
| 401 | `unauthorized` | API key 標頭缺失、無效或互相衝突 | 檢查 `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | 金鑰支出上限或組織餘額已耗盡 | 加值或提高上限 |
| 403 | `insufficient_scope` | 金鑰有範圍限制，無法使用 Agents 資源 | 使用標準的 Console 建立金鑰 |
| 403 | `org_disabled` | 該組織不允許執行 Agents | 聯絡支援 |
| 404 | `not_found` | 該資源在你的組織中不存在 | 檢查 ID |
| 409 | `conflict` | 過期的 `row_version`、不允許此變更的狀態，或以不同主體重複使用的 `Idempotency-Key` | 重新讀取資源，然後判斷 |
| 409 | `session_input_pending` | 較早的輸入仍在傳送中 | 等待；不要用新的金鑰重新送出 |
| 409 | `session_input_expired` | 輸入接收已過期 | 再次送出前先檢查歷史記錄 |
| 409 | `session_environment_unavailable` | 執行環境不可用 | 等待或建立新的 Session |
| 413 | `request_too_large` | 請求主體，或由其凍結而成的 Session 組態，超過大小限制 | 送出較小的主體；不要在不變更的情況下重試 |
| 429 | `quota_exceeded` | Agents 配額已超出 | 稍後重試 |
| 502 | `executor_rejected`, `executor_contract_error` | 執行層拒絕了請求或回應異常 | 檢查 Agent 組態，然後重試 |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | 某個相依項暫時不可用 | 使用退避並搭配相同的 `Idempotency-Key` 重試 |

`skill_runtime_incompatible` 也可能出現；它會以 503 回傳，訊息為 `internal error`。

## 串流失敗 {#streaming-failures}

在串流回應開始之後，失敗可能會以通訊協定的串流格式出現，而不是以新的 HTTP 狀態出現。請將串流視為不完整、關閉它、保留應用程式所需的任何部分內容，並且只在請求可安全重複時才重試。

## 另請參閱 {#see-also}

- [錯誤代碼](/api-reference/errors) — 公開回應格式與常見 HTTP 狀態
- [速率限制](/guides/rate-limiting) — `429` 處理與請求平滑化
- [錯誤與重試](/guides/error-handling) — 實作模式
- [驗證](/api-reference/authentication) — 支援的憑證與金鑰生命週期
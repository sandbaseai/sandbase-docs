---
i18nSource: 1ca587f67952664e
title: API 驗證
description: 使用 Bearer 權杖與支援的相容協定 API 金鑰標頭來驗證 SandBase API。
---

# 驗證 {#authentication}

SandBase 使用 API 金鑰來驗證公開 API 請求。本頁說明支援的整合方式與金鑰管理最佳實務。Console 驗證及其內部 API 不屬於公開 API 合約的一部分。

## 驗證方法 {#authentication-methods}

標準 SandBase `/v1/*` 端點需要 Bearer token。Anthropic Messages 與相容 Google Gemini 的操作也接受其原生、相容 SDK 的 API 金鑰位置。

### Bearer token {#bearer-token}

將金鑰包含在 `Authorization` 標頭中：

```http
Authorization: Bearer sk-your-api-key
```

這是 OpenAI 相容 SDK 使用的標準方法。

### Anthropic Messages: x-api-key 標頭 {#anthropic-messages-x-api-key-header}

將金鑰包含在 `x-api-key` 標頭中：

```http
x-api-key: sk-your-api-key
```

此標頭僅支援 `POST /v1/messages`。其他公開端點不會擷取它；對 Chat Completions、`/v1/run` 與資源 API，請使用 Bearer 驗證。

### 優先順序 {#priority}

僅對 `POST /v1/messages` 而言，當兩個標頭都存在時，`x-api-key` 具有優先權。

### 相容 Google Gemini 的 API 金鑰 {#google-gemini-compatible-api-keys}

Gemini GenerateContent 與 Interactions 操作接受 `x-goog-api-key`、`Authorization: Bearer …` 或 `key` 查詢參數，並依該優先順序處理。建議優先使用標頭，因為查詢字串憑證可能出現在日誌與瀏覽器歷史記錄中。請參閱 [Google Gemini](/api-reference/gemini-generate-content) 與 [Gemini Interactions](/api-reference/gemini-interactions) 以了解支援的路徑。

### 擷取邏輯 {#extraction-logic}

標準端點只讀取 `Authorization: Bearer <key>`。Anthropic Messages 中介軟體會先讀取 `x-api-key`，再回退到 Bearer 標頭。Agents 平台資源接受 `Authorization: Bearer` 或 `X-API-Key`（見下文）。[webhook Events API](/api-reference/webhooks)（`/events/webhooks*`）也接受任一標頭，且在兩者都存在時會使用 Bearer 標頭。缺少支援的憑證會回傳 `401 Unauthorized`。

### Agents 平台資源 {#agents-platform-resources}

`/v1/agents*`（包含 `/v1/agents/sessions*`）、`/v1/mcp-connections*`、`/v1/secrets*`，
以及 `/v1/skills*` 可在任一標頭中接受金鑰：

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- 如果同時送出 `Authorization: Bearer` 與 `X-API-Key`，兩者必須帶有相同的金鑰；不同值會回傳 `401 unauthorized`。重複任一標頭也會回傳 401。
- `OpenAI-Beta` 為選用項目。若存在，必須是 `agents=v1`。
- 讀取請求需要 `agents.read` 權限，寫入請求需要 `agents.write`。標準 Console 建立的金鑰兩者皆具備。SandBase 發行的具範圍限制金鑰，例如 CLI Login 金鑰，會回傳 `403 insufficient_scope`。
- `402 spending_limit_exceeded` 表示金鑰的支出上限或組織餘額已耗盡。
- 失敗會使用 [Agents 錯誤包裝](/api-reference/errors#agents-platform-errors)，而不是下方顯示的扁平 `{"error": "…"}` 格式。

## API 金鑰格式 {#api-key-format}

新建立的 Console API 金鑰格式如下：

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| 元件 | 說明 |
|-----------|-------------|
| `sk-` | 標準「secret key」前綴 |
| `xxxx...` | 由 32 個隨機位元組產生的 64 個十六進位字元 |

舊版 `sk-sb-...` 金鑰在到期或被撤銷前仍可使用。用戶端應將金鑰視為不透明字串，
而不是根據其前綴或長度拒絕憑證。

::: warning
切勿在用戶端程式碼、公開儲存庫或日誌中暴露您的 API 金鑰。請將它視為密碼。
:::

## 建立 API 金鑰 {#create-api-keys}

### 透過 Console {#via-console}

1. 登入 [SandBase Console](https://www.sandbase.ai/console)
2. 開啟 **Developer → API Keys**
3. 點選 **New key**
4. 為金鑰提供具描述性的名稱（例如："Production Backend"、"Development"）
5. 立即複製金鑰——之後不會再次顯示

### 金鑰屬性 {#key-properties}

| 屬性 | 說明 |
|----------|-------------|
| Name | 用於識別的人類可讀標籤 |
| Organization | 此金鑰所屬的組織 |
| Enabled | 金鑰是否啟用 |
| Spending Limit | 每個金鑰的可選支出上限 |
| Expires At | 可選到期日 |
| Created At | 金鑰建立時間 |

標準 Console 建立的金鑰使用組織層級存取來存取已文件化的公開 API。SandBase 發行的憑證，例如 CLI Login 金鑰，可以帶有受限範圍。Console 不會為標準金鑰公開使用者選擇的範圍。

## 金鑰生命週期 {#key-lifecycle}

### 輪替 {#rotation}

若要輪替金鑰：

1. 在 Console 中建立新金鑰
2. 更新您的應用程式以使用新金鑰
3. 驗證新金鑰在正式環境中可正常運作
4. 撤銷舊金鑰

::: tip
請務必先建立新金鑰，再撤銷舊金鑰，以避免停機。
:::

### 撤銷 {#revocation}

已撤銷的金鑰無法驗證新的請求。API 會回傳 `401 Unauthorized`，訊息為：

```json
{"error":"API key has been revoked"}
```

### 到期 {#expiration}

金鑰可選擇設定到期日。已到期的金鑰會回傳 `401 Unauthorized`，訊息為：

```json
{"error":"API key has expired"}
```

## 端點驗證需求 {#endpoint-authentication-requirements}

| 端點 | 驗證方式 | 說明 |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | 相容 OpenAI 的 Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents 平台資源 |

SandBase Console 使用獨立的瀏覽器驗證流程。其內部請求不是受支援的公開端點，且不得供整合使用。

## 組織隔離 {#organization-isolation}

API 金鑰會以組織為範圍。當您使用金鑰驗證時：

- 您只能存取屬於您組織的資源
- 使用量與計費會按組織追蹤

## 錯誤回應 {#error-responses}

| HTTP 狀態碼 | 訊息 | 原因 |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | 未提供金鑰 |
| 401 | `invalid API key` | 資料庫中找不到金鑰 |
| 401 | `API key has been revoked` | 金鑰已停用 |
| 401 | `API key has expired` | 金鑰已超過到期日 |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | 已達金鑰層級支出上限；請檢查該端點文件化的錯誤合約 |
| 403 | `API key is not authorized for this endpoint` | 在超出其範圍的端點上使用了具範圍限制的金鑰 |

這些訊息會出現在扁平的 `{"error":"<message>"}` 回應本文中，`403` 範圍錯誤除外。對於模型與帳戶端點，這些錯誤會使用 `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`；
對於 Agents 平台資源，則會使用帶有 `code` `insufficient_scope` 的 [Agents 錯誤包裝](/api-reference/errors#agents-platform-errors)。
## 安全最佳實務 {#security-best-practices}

### 要做 {#do}

- **將金鑰儲存在環境變數中** — 絕不要在原始碼中硬編碼金鑰
- **每個環境使用不同的金鑰** — 開發、預備、正式環境使用不同金鑰
- **設定到期日** — 選擇符合你的安全政策的輪替週期
- **監控使用情況** — 在 Console 中檢查是否有異常活動
- **僅對需要公開 API 存取的工作負載使用標準金鑰** — 將具範圍限制的 CLI Login 憑證保留在其受管理流程中

### 不要做 {#don-t}

- **不要將金鑰提交到版本控制系統** — 將 `.env` 加入 `.gitignore`
- **不要在無關的應用程式之間共用同一把金鑰** — 分開金鑰可讓輪替與事件回應更安全
- **不要在用戶端程式碼中暴露金鑰** — 一律透過你的後端代理
- **不要記錄 API keys** — 在應用程式日誌中遮蔽金鑰

### 環境變數範例 {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## 依金鑰的速率限制 {#rate-limiting-by-key}

請求限制是依組織的帳戶等級設定，並由其所有 API keys 共用，因此建立更多
keys 不會提高限制。API 不會傳送剩餘配額標頭。

請參閱 [速率限制](/guides/rate-limiting) 以了解限制與處理 429 回應的詳細資訊。
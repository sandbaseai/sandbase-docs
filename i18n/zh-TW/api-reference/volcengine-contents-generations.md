---
i18nSource: 03c8a99319e96858
title: Seedance 影片（Volcengine Ark Protocol）
description: 透過 Volcengine Ark Contents Generations 任務協定產生 Seedance 2.0 與 2.5 影片，包含輸入、輪詢、計費與媒體 Assets。
aside: false
outline: false
apiReference:
  title: Seedance 影片
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: 提交一個 Seedance 影片任務。提交成功會回傳 HTTP 200 與一個 SandBase 任務 id。
  groups:
    - title: 請求本文
      fields:
        - name: model
          type: string
          required: true
          description: 支援的模型識別碼：bytedance/seedance/2.0-official 或 bytedance/seedance/2.5-official。
        - name: content
          type: array
          required: true
          description: 輸入的文字與可選媒體。項目結構會由模型驗證。
        - name: duration
          type: integer
          required: false
          description: 原樣轉送給模型。適用模型驗證。
        - name: resolution
          type: string
          required: false
          description: 原樣轉送給模型。適用模型驗證。
        - name: ratio
          type: string
          required: false
          description: 原樣轉送給模型。適用模型驗證。
        - name: generate_audio
          type: boolean
          required: false
          description: 原樣轉送給模型。支援時請求產生音訊。
  examples:
    - label: Text to video
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "bytedance/seedance/2.0-official",
            "content": [{"type": "text", "text": "A paper boat crossing a rain puddle"}],
            "duration": 5,
            "resolution": "720p"
          }'
  response:
    status: 200 OK
    code: '{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }'
---

<ApiReferencePage />

## Seedance 指南 {#seedance-guide}

Seedance 可根據文字、起始與結束畫面，以及多模態參考（例如圖片、影片與音訊）生成影片。可用於從簡單的文字轉影片片段，到依循視覺主體、攝影機運動與配樂的導演式鏡頭。

生成是非同步的。先提交任務，然後輪詢直到它達到終止狀態。

## 選擇模型 {#choosing-a-model}

| `model` | 最適合 | 輸出解析度 |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | 1080p 交付與可用的最高輸出解析度 | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | 當 480p 或 720p 已足夠時的較低成本生成 | 480p, 720p |

這兩個模型都接受相同的多模態輸入，並在單一請求格式中支援文字轉影片、圖片轉影片，以及多模態參考工作流程。當 480p 或 720p 已符合需求且你想要較低價格的選項時，選擇 `2.0-official`。當你需要 1080p 時，選擇 `2.5-official`。

## API 參考 {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

不支援列出任務，以及取消或刪除任務。請儲存回傳的任務 `id` 以便擷取結果。

每個請求都必須使用建立任務時相同的 API key 進行驗證：

```
Authorization: Bearer $SANDBASE_API_KEY
```

`model` 值必須與 [選擇模型](#選擇模型) 中的其中一個名稱相符。輪詢是取得結果的支援方式；請勿依賴此端點的 `callback_url`。

## 快速開始 {#quickstart}

提交任務：

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "A slow cinematic push across an alpine lake at sunrise"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5,
    "generate_audio": true
  }'
```

```json
{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }
```

每隔 5 到 10 秒輪詢一次該 id，直到 `status` 為 `succeeded`、`failed`、`expired` 或 `cancelled`：

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/158d2649-e01d-45b9-b88a-ef3c450c601c \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "158d2649-e01d-45b9-b88a-ef3c450c601c",
  "model": "bytedance/seedance/2.5-official",
  "status": "succeeded",
  "created_at": 1787059000,
  "updated_at": 1787059150,
  "content": { "video_url": "https://media.sandbase.ai/files/158d2649.../0.mp4" },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

生成的影片可在 `content.video_url` 取得。

## 選擇輸入工作流程 {#choose-an-input-workflow}

此 API 支援七種常見的輸入工作流程。`content` 中的每個項目都有一個 `type`；項目類型與角色的組合會決定工作流程：

| 目標 | `content` 組合 | 適用情境 |
| --- | --- | --- |
| 文字轉影片 | Text | 場景可以完全用提示詞描述 |
| 讓起始畫面動起來 | Text（可選）+ 帶有 `first_frame` 的 image | 第一幀必須與提供的圖片相符 |
| 在兩個畫面之間轉場 | Text（可選）+ `first_frame` + `last_frame` | 鏡頭需要受控的開頭與結尾 |
| 跟隨視覺參考 | Text（可選）+ 帶有 `reference_image` 的 image | 主體、產品、服裝或視覺風格應保持可辨識 |
| 跟隨動作或攝影語言 | Text（可選）+ 帶有 `reference_video` 的 video | 動作、節奏、剪輯節拍或攝影機運動來自參考片段 |
| 加入音訊參考 | Text/image/video + 帶有 `reference_audio` 的 audio | 對白、音樂、聲音或音效設計應引導結果 |
| 完整多模態導演指示 | Text + image + video + audio 參考 | 不同素材共同控制外觀、動作與聲音於同一鏡頭中 |

音訊不能單獨使用。任何包含 audio 項目的請求，也必須至少包含一個 text、image 或 video 項目。

### Content 項目格式 {#content-item-shapes}

```json
{ "type": "text", "text": "A puppy running across a sunlit lawn" }
```

```json
{ "type": "image_url", "image_url": { "url": "https://example.com/ref.jpg" }, "role": "reference_image" }
```

```json
{ "type": "video_url", "video_url": { "url": "https://example.com/ref.mp4" }, "role": "reference_video" }
```

```json
{ "type": "audio_url", "audio_url": { "url": "https://example.com/bgm.mp3" }, "role": "reference_audio" }
```

`role` 說明模型應如何使用該素材：

| 素材 | `role` | 效果 |
| --- | --- | --- |
| Image | `first_frame` | 將圖片作為開頭畫面 |
| Image | `last_frame` | 將圖片作為結尾畫面；同一請求中需包含 `first_frame` |
| Image | `reference_image` | 參考主體、構圖、產品、服裝或視覺風格 |
| Video | `reference_video` | 參考動作、攝影機運鏡、節奏或剪輯節拍 |
| Audio | `reference_audio` | 參考聲音、對白、音樂或聲音設計 |

Image 項目可接受公開 URL 或內嵌的 `data:image/...;base64,...` 值。Video 與 audio 參考應使用模型可下載的公開 URL。

包含任何 `video_url` 項目會將請求置於 video-to-video 模式，這會改變 token rate。請參閱 [Billing](#billing)。

## 常見範例 {#common-recipes}

以下範例展示 request body。請將其中任一個送至 [快速開始](#快速開始) 中所示的 create-task 端點。

### 讓第一幀動起來 {#animate-a-first-frame}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "The woman slowly looks up and smiles as the camera gently pushes in"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 5,
  "generate_audio": true
}
```

### 建立從第一幀到最後一幀的轉場 {#create-a-first-to-last-frame-transition}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "A smooth transition from a bright afternoon into a neon-lit night"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"},
    {"type": "image_url", "image_url": {"url": "https://example.com/last-frame.jpg"}, "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 6
}
```

### 使用圖片、影片與音訊參考來導演鏡頭 {#direct-a-shot-with-image-video-and-audio-references}

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "First-person fruit tea commercial, camera pushes in on the layered foam"},
      {"type": "image_url", "image_url": {"url": "https://example.com/ref.jpg"}, "role": "reference_image"},
      {"type": "video_url", "video_url": {"url": "https://example.com/ref.mp4"}, "role": "reference_video"},
      {"type": "audio_url", "audio_url": {"url": "https://example.com/bgm.mp3"}, "role": "reference_audio"}
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 11
  }'
```

請使用提示詞為每個參考素材分配明確任務：例如，「保留圖片中的產品外觀，使用影片中的攝影機運動，並遵循音訊的節奏。」這比要求每個素材控制整體結果更可靠。

## 撰寫有效的提示詞 {#writing-an-effective-prompt}

實用的提示詞通常遵循以下順序：

1. **主體** — 鏡頭中出現的人或物。
2. **動作** — 有什麼變化或移動。
3. **場景** — 地點、時間、天氣與周遭細節。
4. **視覺風格** — 電影感、紀錄片、產品廣告、動畫等等。
5. **攝影機** — 構圖、鏡頭感、攝影機運動與剪輯。
6. **聲音** — 當啟用 `generate_audio` 時的對白、環境音、音樂或效果。

請明確說明哪些內容必須保持穩定。例如：「產品標籤保持可讀，攝影機做一次緩慢推近，沒有場景切換，保留自然室內音。」當存在多個參考素材時，請描述要從每個素材取用哪種視覺或動作特質。
## 輸出選項 {#output-options}

| 參數 | 類型 | 預設值 | 值 |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` 不支援 `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` 會根據輸入與提示詞選擇比例 |
| `duration` | integer | `5` | 4 到 15 秒，或使用 `-1` 讓模型在支援範圍內自行選擇 |
| `generate_audio` | boolean | `true` | 產生同步的語音、音效與背景音樂 |
| `seed` | integer | `-1` | `-1` 到 `2^32-1`。相同的提示詞與 seed 會產生相似但不完全相同的輸出 |
| `watermark` | boolean | `false` | 在右下角加入 AI 生成的浮水印 |
| `tools` | array | `[]` | `[{"type": "web_search"}]` 可在規劃鏡頭時啟用網頁搜尋 |

### 任務控制 {#task-control}

| 參數 | 類型 | 預設值 | 備註 |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | 任務逾時秒數，範圍為 3600 到 259200。超過此時間的任務會變成 `expired` |
| `service_tier` | string | `default` | 這些模型不支援 `flex` |
| `safety_identifier` | string | — | 不透明的終端使用者識別碼，最多 64 個字元。請傳送雜湊值，不要傳送原始個人資料 |

### 畫面尺寸 {#frame-size}

`resolution` 和 `ratio` 會共同決定像素尺寸：

| 解析度 | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## 任務狀態 {#task-status}

| `status` | 意義 | 處理方式 |
| --- | --- | --- |
| `queued` | 已接受，等待開始 | 每 5 到 10 秒持續輪詢 |
| `running` | 生成中 | 持續輪詢 |
| `succeeded` | 完成 | 下載 `content.video_url` |
| `failed` | 因內容審核被拒，或模型發生錯誤 | 閱讀 `error.message`。重新嘗試前先調整提示詞 |
| `expired` | 超過 `execution_expires_after` 執行時間 | 重新提交 |
| `cancelled` | 在生成開始前結束 | 重新提交 |

### 任務欄位 {#task-fields}

| 欄位 | 類型 | 備註 |
| --- | --- | --- |
| `id` | string | 提交時回傳的任務 id |
| `model` | string | 你送出的 `model` 值 |
| `status` | string | 參見上方 |
| `created_at` | integer | Unix 秒數 |
| `updated_at` | integer | Unix 秒數。任務完成前會等於 `created_at` |
| `content` | object | 在任務成功前為空。包含生成的 `video_url` |
| `usage` | object | Token 計數。參見 [計費](#billing) |
| `error` | object | 於 `failed` 和 `expired` 時存在。包含 `code` 和 `message` |

### 完整 Python 流程 {#complete-python-flow}

```python
import os
import time

import requests

BASE_URL = "https://api.sandbase.ai/api/v3/contents/generations/tasks"
HEADERS = {
    "Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}",
    "Content-Type": "application/json",
}

task = requests.post(
    BASE_URL,
    headers=HEADERS,
    json={
        "model": "bytedance/seedance/2.5-official",
        "content": [
            {
                "type": "text",
                "text": "A quiet shoreline at sunrise, gentle waves, one slow camera push-in",
            }
        ],
        "ratio": "16:9",
        "resolution": "720p",
        "duration": 5,
        "generate_audio": True,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    print(data["status"])

    if data["status"] == "succeeded":
        print(data["content"]["video_url"])
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## 計費 {#billing}

這些模型會依據 `usage.completion_tokens` 計費，任務完成時會回報此值。Token 費率取決於兩個
維度：

- **輸入是否包含影片。** 影片轉影片請求，也就是任何類型為 `video_url` 的 `content` 項目，費率會
  低於文字轉影片。
- **輸出解析度。** 對於 `2.5-official`，1080p 的費率高於 480p 和 720p。`2.0-official` 的費率不會因
  解析度而改變。

`usage` 會回報 `completion_tokens` 和 `total_tokens`，目前兩者相同。任務執行期間此欄位為空。
實際費用請參閱你的 [帳戶歷史](/api-reference/account/history)，目前費率請參閱
[定價指南](/guides/billing)。

## 錯誤 {#errors}

無效請求會立即回傳錯誤。生成期間的錯誤會在輪詢後出現在任務中。兩者都會使用包含機器可讀
`code` 與人類可讀 `message` 的 `error` 物件：

```json
{ "error": { "code": "InvalidParameter", "message": "model is required", "type": "BadRequest" } }
```

| HTTP | `code` | `type` |
| --- | --- | --- |
| 400 | `InvalidParameter` | `BadRequest` |
| 401 | `AuthenticationError` | `Unauthorized` |
| 403 | `PermissionDenied` | `Forbidden` |
| 404 | `ResourceNotFound` | `NotFound` |
| 429 | `RateLimitExceeded` | `TooManyRequests` |
| 500 | `InternalServiceError` | `InternalServerError` |
| 503 | `InternalServiceError` | `ServiceUnavailable` |

常見的復原步驟：

| 結果 | 建議嘗試 |
| --- | --- |
| `400 InvalidParameter` | 檢查模型名稱、必要內容、角色、解析度、時長與素材 URL |
| 任務狀態 `failed` 且為內容審核錯誤 | 重新撰寫提示詞，或在再次提交前替換被標記的參考素材 |
| 任務狀態 `expired` | 提交新任務；若是高解析度或長片段，可考慮將 `execution_expires_after` 設得更長 |
| `429 RateLimitExceeded` | 你的組織已達到影片併發上限或每分鐘限制；請參閱 [併發限制](/guides/concurrency-limits)。等待正在執行的任務完成，或使用指數退避後重試 |
| `503 ServiceUnavailable` | 稍待片刻後重試相同請求 |
## 使用已註冊的媒體 Assets {#use-registered-media-assets}

SandBase 在 `/v1/assets` 提供官方相容的 Asset 協定。Asset 請求與回傳的 `asset://`
參照遵循官方協定，而該參照會在原生 ByteDance Contents
Generations 請求中原樣傳遞。`bytedance/seedance/2.5-official` 與 `bytedance/seedance/2.0-official` 都接受該參照，
其使用方式與接受公開 HTTP(S) URL 時相同。

完整流程如下：

1. 使用 `POST /v1/assets` 註冊可存取的媒體 URL。
2. 查詢 `GET /v1/assets/{external_id}`，直到提供者回報該 Asset 可用。
3. 將回傳的 `asset_url` 放入 Seedance 的 `content` 項目中，並提交生成任務。

### 官方相容的 Asset 操作 {#official-compatible-asset-operations}

| 方法 | 路徑 | 用途 |
| --- | --- | --- |
| `POST` | `/v1/assets` | 註冊可存取的媒體 URL，並接收官方相容的 `asset://` 參照 |
| `GET` | `/v1/assets/{external_id}` | 讀取提供者狀態並取得目前的預覽/下載 URL |

目前公開 API 只提供註冊與查詢。Asset 群組、列表、重新命名、更新與刪除都不是公開操作。Assets 隸屬於與 API key 相關聯的組織。

### 步驟 1：註冊 Asset {#step-1-register-the-asset}

將可存取的 URL 傳送到 `POST /v1/assets`。`asset_type` 區分大小寫，且必須是 `Image`、`Video` 或 `Audio`：

```bash
curl -X POST https://api.sandbase.ai/v1/assets \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/product-reference.png",
    "asset_type": "Image",
    "name": "Product reference"
  }'
```

從回應中保存 `asset_url`：

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

`asset://` 後面的值就是官方相容查詢操作所使用的 `external_id`。

### 步驟 2：檢查就緒狀態 {#step-2-check-readiness}

使用 `external_id` 查詢 Asset，不要包含 `asset://` 前綴：

```bash
curl https://api.sandbase.ai/v1/assets/asset-20260710150403-hx4hf \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "external_id": "asset-20260710150403-hx4hf",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "status": "Active",
  "asset_type": "Image",
  "name": "Product reference",
  "download_url": "https://media.example.com/current-signed-url",
  "created_at": "2026-07-10T15:04:03Z"
}
```

請將 `status` 視為開放式的提供者值，而不是完整列舉。請等到提供者回報可用狀態後，再提交生成任務；常見的就緒值是 `Active`。`download_url` 由提供者管理，處理中可能為空。當你需要目前的預覽 URL 時，再次查詢 Asset。Seedance 請持續使用永久性的 `asset_url`，不要複製 `download_url`。

### 步驟 3：使用 Asset 生成 {#step-3-generate-with-the-asset}

將 `asset_url` 放入與媒體類型相符的 URL 欄位。此範例使用已註冊的圖片作為視覺參考：

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {
        "type": "text",
        "text": "Create a cinematic product shot. Keep the bottle shape and label from the reference image."
      },
      {
        "type": "image_url",
        "image_url": {"url": "asset://asset-20260710150403-hx4hf"},
        "role": "reference_image"
      }
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 5,
    "generate_audio": true
  }'
```

建立回應會回傳任務 `id`。依照所選模型頁面中的說明輪詢
`GET /api/v3/contents/generations/tasks/{task_id}`。

### 選擇 content 項目與角色 {#choose-the-content-item-and-role}

| Asset 類型 | `content[].type` | URL 欄位 | 支援的角色 | 用途 |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | 以這個精確畫面作為影片起始 |
| Image | `image_url` | `image_url.url` | `last_frame` | 以這個畫面作為結尾；同一請求中需包含 `first_frame` |
| Image | `image_url` | `image_url.url` | `reference_image` | 保留主體、產品、構圖、服裝或視覺風格 |
| Video | `video_url` | `video_url.url` | `reference_video` | 遵循動作、節奏、攝影運鏡或剪輯節奏 |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | 遵循聲音、對話、音樂或音效設計 |

Audio 不能是唯一輸入。請將 `reference_audio` Asset 與文字、圖片或影片搭配使用。任何包含 `video_url`
的請求都會使用 video-to-video 計費費率。

#### Video Asset 範例 {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Audio Asset 範例 {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### 直接使用 URL 還是 `asset://` 參照？ {#direct-url-or-asset-reference}

| 輸入 | 最適合的情況 | 取捨 |
| --- | --- | --- |
| 公開 HTTP(S) URL | 媒體已經託管，且只會使用一次 | 路徑最快，但 URL 必須在任務提交與提供者抓取期間持續可存取 |
| `asset://` 參照 | 媒體會透過官方 Asset 協定重複使用 | 需要先經過註冊/就緒步驟，之後可為後續 Seedance 任務提供永久參照 |

關於請求參數、輪詢、任務狀態與計費，請參閱上方的 [Seedance 指南](#seedance-guide)。

## 官方 ByteDance 資源 {#official-bytedance-resources}
- [Seedance 影片生成文件](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [建立內容生成任務 API](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Seedance 2.0 提示詞指南](https://www.volcengine.com/docs/82379/2222480?lang=en)
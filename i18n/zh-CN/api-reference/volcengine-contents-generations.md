---
i18nSource: 03c8a99319e96858
title: Seedance 视频（Volcengine Ark Protocol）
description: 通过 Volcengine Ark Contents Generations 任务协议生成 Seedance 2.0 和 2.5 视频，包括输入、轮询、计费和媒体 Assets。
aside: false
outline: false
apiReference:
  title: Seedance 视频
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: 提交一个 Seedance 视频任务。提交成功会返回 HTTP 200 和一个 SandBase task id。
  groups:
    - title: 请求体
      fields:
        - name: model
          type: string
          required: true
          description: 支持的模型标识符：bytedance/seedance/2.0-official 或 bytedance/seedance/2.5-official。
        - name: content
          type: array
          required: true
          description: 输入文本和可选媒体输入。条目形状由模型校验。
        - name: duration
          type: integer
          required: false
          description: 原样转发给模型。适用模型校验。
        - name: resolution
          type: string
          required: false
          description: 原样转发给模型。适用模型校验。
        - name: ratio
          type: string
          required: false
          description: 原样转发给模型。适用模型校验。
        - name: generate_audio
          type: boolean
          required: false
          description: 原样转发给模型。支持时请求生成音频。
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

Seedance 可根据文本、首尾帧以及图像、视频和音频等多模态参考生成视频。它既可用于简单的文本转视频片段，也可用于跟随视觉主体、镜头运动和配乐的定向镜头。

生成是异步的。提交任务后，轮询直到它达到终态。

## 选择模型 {#choosing-a-model}

| `model` | 最适合 | 输出分辨率 |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | 1080p 交付和可用的最高输出分辨率 | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | 当 480p 或 720p 已足够时，选择更低成本的生成 | 480p, 720p |

这两个模型接受相同的多模态输入，并在单个请求结构中支持文本转视频、图像转视频和多模态参考工作流。当 480p 或 720p 已满足需求且你希望选择更低价格的方案时，选 `2.0-official`。当你需要 1080p 时，选 `2.5-official`。

## API 参考 {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

不支持列出任务，也不支持取消或删除任务。请保存返回的任务 `id` 以便检索结果。

使用创建任务时相同的 API key 对每个请求进行认证：

```
Authorization: Bearer $SANDBASE_API_KEY
```

`model` 的值必须与 [选择模型](#choosing-a-model) 中的名称之一匹配。轮询是接收结果的支持方式；不要依赖此端点的 `callback_url`。

## 快速开始 {#quickstart}

提交任务：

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

每隔 5 到 10 秒轮询该 id 对应的任务，直到 `status` 为 `succeeded`、`failed`、`expired` 或 `cancelled`：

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

生成的视频可在 `content.video_url` 获取。

## 选择输入工作流 {#choose-an-input-workflow}

该 API 支持七种常见输入工作流。`content` 中的每个项都有一个 `type`；项类型与角色的组合决定所选工作流：

| 目标 | `content` 组合 | 适用场景 |
| --- | --- | --- |
| 文本转视频 | Text | 场景可以完全由提示词描述 |
| 为开场帧添加动画 | Text（可选）+ 带有 `first_frame` 的 image | 首帧必须与提供的图像匹配 |
| 在两帧之间过渡 | Text（可选）+ `first_frame` + `last_frame` | 镜头需要受控的开头和结尾 |
| 跟随视觉参考 | Text（可选）+ 带有 `reference_image` 的 image | 需要让主体、产品、服装或视觉风格保持可识别 |
| 跟随运动或镜头语言 | Text（可选）+ 带有 `reference_video` 的 video | 运动、时长、剪辑节奏或镜头运动来自参考片段 |
| 添加音频参考 | Text/image/video + 带有 `reference_audio` 的 audio | 对话、音乐、声音或音效设计应指导结果 |
| 完整多模态指导 | Text + image + video + audio references | 不同素材共同控制外观、运动和声音，作用于同一个镜头 |

Audio 不能单独使用。任何包含 audio 项的请求都必须至少再包含一个 text、image 或 video 项。

### Content item 形状 {#content-item-shapes}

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

`role` 说明模型应如何使用该素材：

| Asset | `role` | 效果 |
| --- | --- | --- |
| Image | `first_frame` | 将图像用作开场帧 |
| Image | `last_frame` | 将图像用作收尾帧；同一请求中需包含 `first_frame` |
| Image | `reference_image` | 参考主体、构图、产品、服装或视觉风格 |
| Video | `reference_video` | 参考运动、镜头工作、时长或剪辑节奏 |
| Audio | `reference_audio` | 参考声音、对话、音乐或声音设计 |

Image 项可以接受公开 URL 或内联的 `data:image/...;base64,...` 值。Video 和 audio 参考应使用模型可以下载的公开 URL。

包含任何 `video_url` 项会使请求进入 video-to-video 模式，这会改变 token rate。参见
[Billing](#billing)。

## 常见配方 {#common-recipes}

下面的示例展示请求体。将其中任意一个发送到 [快速开始](#quickstart) 中显示的 create-task 端点。

### 为首帧添加动画 {#animate-a-first-frame}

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

### 创建首尾帧过渡 {#create-a-first-to-last-frame-transition}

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

### 使用图像、视频和音频参考来指导镜头 {#direct-a-shot-with-image-video-and-audio-references}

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

使用提示词为每个参考明确分配任务：例如，“保持图像中的产品外观，使用视频中的镜头运动，并遵循音频的节奏。” 这比要求每个素材都控制整个结果更可靠。

## 编写有效的提示词 {#writing-an-effective-prompt}

实用的提示词通常遵循以下顺序：

1. **主体** — 镜头中出现的人或物。
2. **动作** — 发生了什么变化或运动。
3. **场景** — 地点、时间、天气以及周围细节。
4. **视觉风格** — 电影感、纪录片、产品广告、动画等。
5. **镜头** — 构图、镜头质感、镜头运动和剪辑。
6. **声音** — 当启用 `generate_audio` 时的对话、环境声、音乐或音效。

明确说明哪些内容必须保持稳定。例如：“产品标签保持清晰可读，镜头进行一次缓慢推近，没有场景切换，保留自然房间底噪。” 当存在多个参考时，说明应从每个参考中提取哪种视觉或运动特征。
## 输出选项 {#output-options}

| 参数 | 类型 | 默认值 | 取值 |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` 不支持 `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` 会根据输入和提示词选择一个比例 |
| `duration` | integer | `5` | 4 到 15 秒，或使用 `-1` 让模型在支持范围内自行选择 |
| `generate_audio` | boolean | `true` | 生成同步的语音、音效和背景音乐 |
| `seed` | integer | `-1` | `-1` 到 `2^32-1`。相同的提示词和 seed 会生成相似但不完全相同的输出 |
| `watermark` | boolean | `false` | 在右下角添加 AI 生成的水印 |
| `tools` | array | `[]` | `[{"type": "web_search"}]` 在规划镜头时启用网页搜索 |

### 任务控制 {#task-control}

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | 任务超时时间，单位为秒，范围从 3600 到 259200。超过此时间后任务会变为 `expired` |
| `service_tier` | string | `default` | 这些模型不支持 `flex` |
| `safety_identifier` | string | — | 不透明的终端用户标识符，最多 64 个字符。请发送哈希值，不要发送原始个人数据 |

### 帧尺寸 {#frame-size}

`resolution` 和 `ratio` 共同决定像素尺寸：

| 分辨率 | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## 任务状态 {#task-status}

| `status` | 含义 | 该怎么做 |
| --- | --- | --- |
| `queued` | 已接受，等待开始 | 每 5 到 10 秒继续轮询 |
| `running` | 正在生成 | 继续轮询 |
| `succeeded` | 完成 | 下载 `content.video_url` |
| `failed` | 被内容审核拒绝，或模型出错 | 查看 `error.message`。重试前调整提示词 |
| `expired` | 超过 `execution_expires_after` 仍未完成 | 重新提交 |
| `cancelled` | 在生成开始前结束 | 重新提交 |

### 任务字段 {#task-fields}

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 提交时返回的任务 id |
| `model` | string | 你发送的 `model` 值 |
| `status` | string | 见上文 |
| `created_at` | integer | Unix 秒时间戳 |
| `updated_at` | integer | Unix 秒时间戳。任务完成前与 `created_at` 相同 |
| `content` | object | 在任务成功前为空。包含生成的 `video_url` |
| `usage` | object | Token 数量。见 [计费](#billing) |
| `error` | object | 在 `failed` 和 `expired` 时存在。包含 `code` 和 `message` |

### 完整的 Python 流程 {#complete-python-flow}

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

## 计费 {#billing}

这些模型按 `usage.completion_tokens` 计费，任务完成时会报告该值。Token 费率取决于两个
维度：

- **输入是否包含视频。** 视频到视频请求，也就是任何类型为 `video_url` 的 `content` 项，费率
  低于文生视频。
- **输出分辨率。** 对于 `2.5-official`，1080p 的计费高于 480p 和 720p。`2.0-official` 的费率不随
  分辨率变化。

`usage` 会报告 `completion_tokens` 和 `total_tokens`，目前两者相同。任务运行时它为空。
实际费用请查看你的 [账户历史](/api-reference/account/history)，当前费率请查看
[计费指南](/guides/billing)。

## 错误 {#errors}

无效请求会立即返回错误。生成时错误会在轮询后出现在任务中。两者都使用带有机器可读 `code` 和人类可读 `message` 的
`error` 对象：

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

常见恢复步骤：

| 结果 | 尝试什么 |
| --- | --- |
| `400 InvalidParameter` | 检查模型名称、必需内容、角色、分辨率、时长和资源 URL |
| 任务状态 `failed` 且为内容审核错误 | 重新编写提示词，或在再次提交前替换被标记的参考资源 |
| 任务状态 `expired` | 提交新任务；对于高分辨率或长片段，可考虑更长的 `execution_expires_after` |
| `429 RateLimitExceeded` | 你的组织已达到视频并发上限或每分钟限制；请参见 [并发限制](/guides/concurrency-limits)。等待正在运行的任务完成，或使用指数退避重试 |
| `503 ServiceUnavailable` | 稍等片刻后重试相同请求 |
## 使用已注册的媒体 Asset {#use-registered-media-assets}

SandBase 在 `/v1/assets` 提供官方兼容的 Asset 协议。Asset 请求和返回的 `asset://`
引用遵循官方协议，并且该引用会在原生 ByteDance Contents
Generations 请求中原样透传。`bytedance/seedance/2.5-official` 和 `bytedance/seedance/2.0-official` 都接受该引用，
其适用场景与它们通常接受公共 HTTP(S) URL 时相同。

完整工作流程如下：

1. 使用 `POST /v1/assets` 注册一个可访问的媒体 URL。
2. 通过 `GET /v1/assets/{external_id}` 查询，直到提供方报告该 Asset 可用。
3. 将返回的 `asset_url` 放入 Seedance 的 `content` 项中并提交生成任务。

### 官方兼容的 Asset 操作 {#official-compatible-asset-operations}

| 方法 | 路径 | 目的 |
| --- | --- | --- |
| `POST` | `/v1/assets` | 注册一个可访问的媒体 URL，并接收一个官方兼容的 `asset://` 引用 |
| `GET` | `/v1/assets/{external_id}` | 读取提供方状态并获取当前预览/下载 URL |

当前公共 API 仅暴露注册和查询。Asset 分组、列表、重命名、更新和删除都不是公共操作。Assets 归属于与 API key 关联的组织。

### 步骤 1：注册 Asset {#step-1-register-the-asset}

将可访问的 URL 发送到 `POST /v1/assets`。`asset_type` 区分大小写，必须是 `Image`、`Video` 或 `Audio`：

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

保存响应中的 `asset_url`：

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

`asset://` 后面的值就是官方兼容查询操作所使用的 `external_id`。

### 步骤 2：检查就绪状态 {#step-2-check-readiness}

使用 `external_id` 查询 Asset，不要带 `asset://` 前缀：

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

请将 `status` 视为开放式的提供方值，而不是穷举枚举。请等待提供方报告可用状态后再提交生成任务；常见的就绪值是 `Active`。`download_url` 由提供方管理，在处理中可能为空。需要当前预览 URL 时，请再次查询 Asset。Seedance 请求中请继续使用持久化的 `asset_url`，而不是复制 `download_url`。

### 步骤 3：使用 Asset 生成 {#step-3-generate-with-the-asset}

将 `asset_url` 放入与媒体类型匹配的 URL 字段中。此示例使用已注册的图片作为视觉参考：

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

创建响应会返回任务 `id`。按照所选模型页面中的说明轮询 `GET /api/v3/contents/generations/tasks/{task_id}`。

### 选择 content 项和 role {#choose-the-content-item-and-role}

| Asset 类型 | `content[].type` | URL 字段 | 支持的 role | 用途 |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | 从这一精确帧开始视频 |
| Image | `image_url` | `image_url.url` | `last_frame` | 在这一帧结束；同一请求中需包含 `first_frame` |
| Image | `image_url` | `image_url.url` | `reference_image` | 保留主体、产品、构图、服装或视觉风格 |
| Video | `video_url` | `video_url.url` | `reference_video` | 遵循运动、时序、镜头语言或剪辑节奏 |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | 遵循声音、对白、音乐或声音设计 |

Audio 不能作为唯一输入。请将 `reference_audio` Asset 与文本、图片或视频组合使用。任何包含 `video_url` 的请求都会使用视频转视频计费费率。

#### Video Asset 示例 {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Audio Asset 示例 {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### 直接使用 URL 还是 `asset://` 引用？ {#direct-url-or-asset-reference}

| 输入 | 最适合的场景 | 取舍 |
| --- | --- | --- |
| Public HTTP(S) URL | 媒体已经托管并且只使用一次 | 路径最快，但 URL 必须在任务提交和提供方抓取期间保持可访问 |
| `asset://` 引用 | 媒体通过官方 Asset 协议重复使用 | 需要增加注册/就绪检查步骤，但之后可为后续 Seedance 任务提供持久引用 |

有关请求参数、轮询、任务状态和计费，请参见上面的 [Seedance 指南](#seedance-guide)。

## 官方 ByteDance 资源 {#official-bytedance-resources}
- [Seedance 视频生成文档](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [创建内容生成任务 API](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Seedance 2.0 提示词指南](https://www.volcengine.com/docs/82379/2222480?lang=en)
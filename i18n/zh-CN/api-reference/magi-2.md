---
i18nSource: c0b53ac2a34efc67
title: MAGI-2 视频（/v1/run，Ark 和 Sand AI 原生 API）
description: 通过 SandBase 的 /v1/run、Sand AI 的 Ark 兼容 API 或 Sand AI 原生 API 生成带原生音频的 MAGI-2 视频，支持输入、轮询、错误和计费。
aside: false
outline: false
apiReference:
  title: MAGI-2 视频
  operation: Video
  method: POST
  path: /v2/generations
  description: 以 Sand AI 原生格式提交一次 MAGI-2 生成任务。提交成功返回 HTTP 202 和一个生成 ID。
  groups:
    - title: 请求体
      fields:
        - name: model
          type: string
          required: true
          description: magi-2.
        - name: parts
          type: array
          required: true
          description: 恰好一个文本项，外加最多 10 个 reference_image、5 个 reference_video 和 5 个 reference_audio 项。
        - name: duration
          type: integer
          required: true
          description: 输出时长，按整数秒计，4 到 30。
        - name: aspectRatio
          type: string
          required: true
          description: 21:9、16:9、4:3、1:1、3:4 或 9:16。
        - name: resolution
          type: string
          required: false
          description: 仅支持 1080p。省略、null 或空白表示 1080p。
        - name: generateAudio
          type: boolean
          required: false
          description: 原生音轨。默认值为 true。
        - name: enhancePrompt
          type: boolean
          required: false
          description: 提示词增强开关。省略则使用模型默认值。
        - name: seed
          type: integer
          required: false
          description: 省略或 -1 表示随机种子；0 到 4294967295 可固定种子。
  examples:
    - label: Text and a reference image
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/v2/generations \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "magi-2",
            "parts": [
              {"type": "text", "text": "Keep the coastline of the reference image and animate the waves gently."},
              {"type": "reference_image", "image": {"url": "https://example.com/reference.jpg"}}
            ],
            "duration": 5,
            "aspectRatio": "16:9"
          }'
  response:
    status: 202 Accepted
    code: '{ "id": "4cc8c3fa-d9d4-4876-a303-6e5ee0a31910" }'
---

<ApiReferencePage />

## MAGI-2 指南 {#magi-2-guide}

Sand AI 的 MAGI-2 可根据文本、首帧和末帧，或参考图片、视频和音频，生成一段 4 到 30 秒的 1080p 视频，并将对白、音效和音乐与画面一并生成。

生成是异步的。提交请求后，轮询直到它达到终态。下面这三个 API 都运行同一个模型，生成同一个视频，费用也相同。

## 选择一个 API {#choose-an-api}

| | `/v1/run` | Ark 兼容 API | Sand AI 原生 API |
| --- | --- | --- | --- |
| 创建 | `POST /v1/run` | `POST /api/v3/contents/generations/tasks` | `POST /v2/generations` |
| 获取 | `GET /v1/run/{id}` | `GET /api/v3/contents/generations/tasks/{id}` | `GET /v2/generations/{id}` |
| `model` | `sandai/magi-2` | `magi-2` | `magi-2` |
| 请求体 | 扁平字段 | `content` 数组 | `parts` 数组 |
| 输入 | 文本、首帧和末帧、参考内容 | 文本、首帧和末帧、参考内容 | 文本和参考内容 |
| 视频 URL | `outputs[0].url` | `content.video_url` | `output.videoUrl` |
| 最适合 | 新集成，以及会调用其他 SandBase 模型的应用 | 为 Sand AI 的 Ark API 或 Ark SDK 编写的代码 | 为 Sand AI 原生 API 编写的代码 |

为 Sand AI 编写、且仅通过 HTTPS URL 传递媒体的代码，只需要新的 base URL 和 SandBase API key：

| API | Sand AI base URL | SandBase base URL |
| --- | --- | --- |
| Ark 兼容 API | `https://api.sand.ai/compatible/ark/api/v3` | `https://api.sandbase.ai/api/v3` |
| 原生 API | `https://api.sand.ai` | `https://api.sandbase.ai` |

`sandai/magi-2` 在每个 API 上都运行于一个 provider。如果你需要在某个 provider 不可用时切换到另一个 provider，请在 `/v1/run` 上调用按模式划分的模型：`sandai/magi-2/text-to-video`、`sandai/magi-2/image-to-video` 和
`sandai/magi-2/reference-to-video`。

## 输入 {#inputs}

选择一种方式来引导视频：

| 输入 | `/v1/run` | Ark `content` | 原生 `parts` |
| --- | --- | --- | --- |
| 文本 | `prompt` | `{"type": "text"}` | `{"type": "text"}`（始终且仅有一个） |
| 首帧 | `image` | `image_url`，`role: first_frame` | 不可用 |
| 末帧 | `end_image`（需要首帧） | `image_url`，`role: last_frame` | 不可用 |
| 参考图片，最多 10 张 | `images` | `image_url`，`role: reference_image` | `reference_image`，`image.url` |
| 参考视频，最多 5 个 | `videos` | `video_url`，`role: reference_video` | `reference_video`，`video.url` |
| 参考音频，最多 5 个 | `audios` | `audio_url`，`role: reference_audio` | `reference_audio`，`audio.url` |

首尾帧和参考素材不能在同一个请求中组合使用。媒体必须是公开的 HTTPS URL；Ark 和 `/v1/run` API 也接受图片和音频的 `data:` URL。
上传的 Sand AI 资产 ID（`assetId`、`asset://`）不受 SandBase 支持。

常见输出选项：`duration`（4 到 30，按秒计费）、宽高比（`aspect_ratio`、`ratio` 或 `aspectRatio`：
21:9、16:9、4:3、1:1、3:4、9:16）、分辨率仅支持 `1080p`、默认启用原生音频（`generate_audio` /
`generateAudio`），以及可选的 seed。

### 媒体限制 {#media-limits}
| 输入 | 格式 | 单个文件 | 每个请求 |
| --- | --- | --- | --- |
| 提示词 | 文本 | 最多 15,000 个字符 | 最多 1 个 |
| 图片 | JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC、HEIF | 小于 30,000,000 字节；每边最多 16,384 像素，总像素最多 67,108,864 | 最多 10 张参考图片，或首帧（可加末帧） |
| 视频 | MP4 或 MOV，视频编码 H.264 或 H.265；音轨可选：AAC 或 MP3，MOV 还支持 PCM | 最多 200,000,000 字节，2 到 30 秒 | 最多 5 个，总时长最多 30 秒 |
| 音频 | MP3 或 WAV | 最多 15,000,000 字节，2 到 30 秒 | 最多 5 个，总时长最多 30 秒 |

时长按文件实际测量，播放 30.2 秒或 1.9 秒的片段都会被拒绝，请剪辑到 2 到 30 秒之间。视频的音轨如果是 Opus
或上表以外的编码，即使画面是 H.264 也会被拒绝。音频总时长只统计参考音频，不包括参考视频里的声音。媒体 URL
必须无需 Cookie、额外请求头或登录即可下载，长度最多 8,192 个字符。

提示词超过 15,000 个字符会在创建请求时被拒绝（`400`）。大多数媒体限制要先下载文件，所以在生成运行时才检查：
生成会以 `failed` 结束，错误信息会说明问题，且不计费。

## 快速开始：/v1/run {#quickstart-v1-run}

```bash
curl https://api.sandbase.ai/v1/run \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "sandai/magi-2",
    "prompt": "The camera moves from a clear dawn shore to sunset.",
    "image": "https://example.com/first.jpg",
    "end_image": "https://example.com/last.jpg",
    "duration": 5,
    "aspect_ratio": "16:9"
  }'

curl https://api.sandbase.ai/v1/run/$RUN_ID \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

`pending` 和 `running` 表示继续轮询。状态为 `completed` 时，下载 `outputs[0].url`。`failed` 为终态。

## 快速开始：Ark 兼容 API {#quickstart-ark-compatible-api}

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "magi-2",
    "content": [
      {"type": "text", "text": "The camera moves from a clear dawn shore to sunset."},
      {"type": "image_url", "role": "first_frame", "image_url": {"url": "https://example.com/first.jpg"}},
      {"type": "image_url", "role": "last_frame", "image_url": {"url": "https://example.com/last.jpg"}}
    ],
    "duration": 5,
    "ratio": "16:9",
    "resolution": "1080p"
  }'
```

`duration` 和 `ratio` 是必需的，可作为顶层字段，或作为提示词后缀，例如 `--rt 16:9 --dur 5`。轮询
`GET /api/v3/contents/generations/tasks/{id}`：`queued` 和 `running` 表示继续轮询；状态为 `succeeded` 时下载
`content.video_url`；`failed`、`expired` 和 `cancelled` 为终态。请求和响应遵循
[Sand AI 的 Ark 兼容文档](https://platform.sand.ai/docs/ark-generations/)。

## 快速开始：Sand AI 原生 API {#quickstart-sand-ai-native-api}

使用本页上的请求创建一个生成任务（见上方 API 参考），然后获取它：

```bash
curl https://api.sandbase.ai/v2/generations/$GENERATION_ID \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "4cc8c3fa-d9d4-4876-a303-6e5ee0a31910",
  "status": "succeeded",
  "output": {
    "videoUrl": "https://media.sandbase.ai/files/4cc8c3fa-d9d4-4876-a303-6e5ee0a31910/0.mp4",
    "urlExpiresAt": null
  },
  "error": null,
  "createdAt": "2026-12-05T01:55:00.123Z"
}
```

所有五个字段始终都会存在。`queued` 和 `processing` 表示继续轮询；状态为 `succeeded` 时下载
`output.videoUrl`；`failed` 和 `canceled` 为终态，失败的生成任务会携带 `error.code`
（`generation_failed`、`generation_timeout` 或 `content_policy_violation`）以及 `error.message`。拥有该组织的任何 API key 都可以获取生成任务。

请求会按照 Sand AI 的文档进行校验：未知字段（包括 `watermark`，即使为 `false`）、`role` 以及除 `resolution` 之外的 `null` 值都会返回 `400 invalid_parameter`，并在 `details` 中给出字段路径，例如
`{"parts[1].image.url": "..."}`。不是 JSON object 的请求体，或重复键，都会返回 `400 invalid_request`。请求和响应遵循
[Sand AI 的原生 API 文档](https://platform.sand.ai/docs/create-generation/)。

## 错误 {#errors}

| HTTP | Ark 兼容 API | 原生 API | 含义 |
| --- | --- | --- | --- |
| 400 | `InvalidParameter` / `MissingParameter` | `invalid_parameter`, `invalid_request`, `model_not_supported`, `invalid_image_url`, `invalid_media_url` | 修正请求 |
| 400 / 402 | `InsufficientBalance` (400) 或 `PermissionDenied` (402) | `insufficient_credits` (400) | 添加 credits |
| 403 / 400 | `PermissionDenied` (403) | `insufficient_credits` (400, 仅创建) | API key 已达到消费上限；在 Console 中提高上限 |
| 401 | `AuthenticationError` | `invalid_api_key` | 检查 API key |
| 403 | `PermissionDenied` / `AccessDenied` | `permission_denied`, `organization_banned` | 该账户尚不能使用该模型，或该 key 受到限制 |
| 404 | `ResourceNotFound` | `generation_not_found` | 未知 id，或属于其他人 |
| 429 | `RateLimitExceeded` | `rate_limit_exceeded` | 降低请求频率，或等待正在运行的生成任务 |
| 5xx | `InternalServiceError`, `ServiceUnavailable` | `internal_error`, `service_unavailable` | 对读取请求进行退避重试；不要自动重新发送创建请求 |

MAGI-2 是付费模型：组织在首次充值后即可调用。失败的生成任务不会计费。

## 计费 {#billing}

输出视频每秒 $0.08，包含原生音频。4 秒费用为 $0.32，5 秒费用为 $0.40，30 秒费用为 $2.40。所有 API 的价格相同。
## 与 Sand AI 的差异 {#differences-from-sand-ai}

- 生成和任务 ID 是 UUID 字符串，不是十进制整数。请将它们视为不透明字符串；不要将其解析为整数。
- 视频 URL 由 SandBase 存储且不会过期，因此 `urlExpiresAt` 为 `null`（Sand AI 返回的是 60 分钟的签名 URL）。
- 速率限制和并发遵循你的 SandBase 组织设置，而不是 Sand AI 的默认值。
- 不支持上传的 Sand AI 资源（`POST /v1/assets`、`assetId`、`asset://`）；请传入公开的 HTTPS URL。已经使用 HTTPS URL 的请求无需更改即可正常工作。
- 参考媒体会按类型分组发送给模型（图片，然后是视频，然后是音频）；每种类型内部的顺序会保留，但不同类型之间的相对顺序不会保留。
- 大多数媒体下载和审核失败会在生成运行时以 `failed` 生成的形式暴露，而不是在创建请求时返回错误。
- 原生 API 请求体限制为 4 MiB。
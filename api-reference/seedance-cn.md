---
title: Seedance 国内版（火山方舟原生协议）
lang: zh-CN
description: 通过火山方舟 Contents Generations 原生协议调用国内线路的 Seedance 2.0、2.0 Fast、2.0 Mini、2.5、2.5 Flash 及高清放大版，请求体原样透传，按火山官方 token 价计费。
---

# Seedance 国内版（火山方舟原生协议）

Seedance 国内版是一组只走中国大陆线路的 Seedance 视频模型。接口与火山方舟的 Contents Generations 原生协议一致：请求体和返回体都按火山的格式，SandBase 不改写输入的素材地址，也不转存生成的视频。

适合这些场景：

- 素材和业务都在国内，希望请求走国内线路。
- 已经在用火山方舟 SDK 或原生 HTTP 接口，想少改代码接入。
- 希望按火山方舟官方 token 价计费。

如果你需要平台托管成片地址、自动处理素材上传，请改用 [Seedance 视频](/api-reference/volcengine-contents-generations) 里的 `-official` 模型。

## 可用模型 {#models}

| `model` | 对应火山模型 | 输出分辨率 | 输出时长 |
| --- | --- | --- | --- |
| `bytedance/seedance/2.5-official-cn` | Seedance-2.5 | 480p、720p、1080p、4K | 4–30 秒 |
| `bytedance/seedance/2.5-flash-official-cn` | Seedance-2.5-flash | 480p、720p | 4–30 秒 |
| `bytedance/seedance/2.0-official-cn` | Seedance-2.0 | 480p、720p、1080p、4K | 4–15 秒 |
| `bytedance/seedance/2.0-fast-official-cn` | Seedance-2.0-fast | 480p、720p | 4–15 秒 |
| `bytedance/seedance/2.0-mini-official-cn` | Seedance-2.0-mini | 480p、720p | 4–15 秒 |

| `bytedance/seedance/2.5-official-cn-hd` | Seedance-2.5（高清放大） | 480p、720p、1080p、4K | 4–30 秒 |
| `bytedance/seedance/2.0-official-cn-hd` | Seedance-2.0（高清放大） | 480p、720p、1080p、4K | 4–15 秒 |

以上模型的请求格式相同，都支持文生视频、首帧、首尾帧和多模态参考。`duration` 传 `-1` 时由模型在支持范围内自行决定时长。各模型支持的参数以[火山方舟 Seedance 文档](https://www.volcengine.com/docs/82379)为准。

这些模型只能通过本页的接口调用：不出现在[模型列表](/api-reference/models/list)里，也不能用 `/v1/run` 调用。

## 高清放大版（`-official-cn-hd`） {#hd}

`2.0-official-cn-hd` 和 `2.5-official-cn-hd` 用 720p 生成，再放大到 1080p 或 4K，单价与直接生成相同档位的视频一致。

- `480p`、`720p` 直接生成；`1080p`、`4k` 先生成 720p，再放大。调用方只提交一次、只有一个任务。
- 成片由 SandBase 转存，`content.video_url` 是平台地址，不会过期失效。输入素材仍原样转发给火山。
- 查询结果的 `resolution` 是请求的档位；`usage.completion_tokens` 按请求档位折算，与火山直接生成该档位时的用量一致（官方用量公式，按返回的 `ratio` 取官方尺寸）。
- 火山生成完成后还要放大，这段时间任务仍是 `running`，不会先返回 720p 原片。放大失败时任务失败，不收费。

## 和 `-official` 模型的区别 {#differences}

| | 国内版 `-official-cn` | `-official` |
| --- | --- | --- |
| 线路 | 只走中国大陆线路 | 平台按可用性路由 |
| 输入素材 | 原样转发给上游，不转存、不注册素材库 | 外部地址会先自动注册到上游素材库 |
| 成片地址 | 火山返回的签名临时链接，平台不留副本（`-cn-hd` 除外，见[高清放大版](#hd)） | 平台转存后的地址 |
| 计费 | 火山方舟官方 token 价，换算成美元 | 见对应模型价格 |

## 接入方式 {#setup}

| 项目 | 值 |
| --- | --- |
| Base URL | `https://api.sandbase.ai/api/v3` |
| 提交任务 | `POST /api/v3/contents/generations/tasks` |
| 查询任务 | `GET /api/v3/contents/generations/tasks/{task_id}` |
| 鉴权 | `Authorization: Bearer $SANDBASE_API_KEY` |

不支持列出任务、取消或删除任务。请保存提交时返回的任务 `id`，用它轮询结果。查询任务时要用提交任务的同一个 API Key。

已经接入火山方舟的项目，只需要改三处：

1. Base URL 换成 `https://api.sandbase.ai/api/v3`。
2. API Key 换成 SandBase 的 Key。
3. `model` 换成上表中的模型名，例如把 `doubao-seedance-2-5-260628` 换成 `bytedance/seedance/2.5-official-cn`。

请求体的其他字段原样转发给火山，不用改。

## 快速开始 {#quickstart}

提交任务：

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official-cn",
    "content": [
      {"type": "text", "text": "清晨的高山湖面，薄雾缓缓散开，镜头慢慢推进"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5
  }'
```

```json
{ "id": "8fd6bd74-0cdf-49b3-a43a-8d63b5c1f9ae" }
```

每 5–10 秒查询一次，直到 `status` 变为 `succeeded`、`failed`、`expired` 或 `cancelled`：

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/8fd6bd74-0cdf-49b3-a43a-8d63b5c1f9ae \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "8fd6bd74-0cdf-49b3-a43a-8d63b5c1f9ae",
  "status": "succeeded",
  "resolution": "720p",
  "ratio": "16:9",
  "duration": 5,
  "content": {
    "video_url": "https://ark-acg-cn-beijing.tos-cn-beijing.volces.com/doubao-seedance-2-5/...mp4?X-Tos-Signature=..."
  },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

`content.video_url` 是火山返回的签名临时链接，**过期后无法访问，SandBase 不保存副本**。拿到后请尽快下载，存到自己的存储里。

### Python 完整示例 {#python}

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
        "model": "bytedance/seedance/2.0-mini-official-cn",
        "content": [
            {"type": "text", "text": "云层缓缓飘过山脊，镜头轻轻横移"},
            {
                "type": "image_url",
                "image_url": {"url": "https://example.com/first-frame.jpg"},
                "role": "first_frame",
            },
        ],
        "ratio": "adaptive",
        "resolution": "480p",
        "duration": 5,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    if data["status"] == "succeeded":
        video = requests.get(data["content"]["video_url"])  # 链接会过期，及时下载
        with open(f"{task_id}.mp4", "wb") as f:
            f.write(video.content)
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## 输入素材 {#inputs}

`content` 的写法与火山方舟一致：每一项带 `type`，图片、视频、音频用 `role` 说明用途。

| 素材 | `type` | `role` | 作用 |
| --- | --- | --- | --- |
| 文本 | `text` | — | 描述画面、动作、镜头和声音 |
| 图片 | `image_url` | `first_frame` | 作为首帧 |
| 图片 | `image_url` | `last_frame` | 作为尾帧，同一请求里要有 `first_frame` |
| 图片 | `image_url` | `reference_image` | 参考主体、产品、服装或画面风格 |
| 视频 | `video_url` | `reference_video` | 参考动作、运镜和节奏 |
| 音频 | `audio_url` | `reference_audio` | 参考人声、对白、音乐或音效 |

音频不能单独输入，必须和文本、图片或视频一起提交。请求里只要有 `video_url`，就按“输入包含视频”的价格计费。

素材地址会**原样转发给火山**，SandBase 不下载、不转存、也不注册到素材库，因此：

- 地址必须能被火山从公网直接下载。国内对象存储或 CDN 的地址通常更稳定。
- 上游会对直接传入的图片做真人检测，含真人的图片可能在提交时被拒绝。

更多组合示例和提示词写法见 [Seedance 视频](/api-reference/volcengine-contents-generations#choose-an-input-workflow)。

## 计费 {#billing}

按任务结束时返回的 `usage.completion_tokens` 计费，只对成功生成的视频收费，因审核等原因失败的任务不收费。单价按火山方舟官方价换算成美元（汇率 1 USD = 6.67 CNY）。

| `model` | 分辨率 | 输入不含视频（USD / 百万 token） | 输入包含视频（USD / 百万 token） | 火山官方价（元 / 百万 token） |
| --- | --- | ---: | ---: | --- |
| `2.5-official-cn` | 480p、720p | 10.4948 | 6.2969 | 70 / 42 |
| | 1080p | 11.5442 | 6.8966 | 77 / 46 |
| | 4K | 4.6477 | 2.8486 | 31 / 19 |
| `2.5-flash-official-cn` | 480p、720p | 6.8966 | 4.1979 | 46 / 28 |
| `2.0-official-cn` | 480p、720p | 6.8966 | 4.1979 | 46 / 28 |
| | 1080p | 7.6462 | 4.6477 | 51 / 31 |
| | 4K | 3.8981 | 2.3988 | 26 / 16 |
| `2.0-fast-official-cn` | 480p、720p | 5.5472 | 3.2984 | 37 / 22 |
| `2.0-mini-official-cn` | 480p、720p | 3.4483 | 2.0990 | 23 / 14 |

`2.5-official-cn-hd`、`2.0-official-cn-hd` 的单价分别与 `2.5-official-cn`、`2.0-official-cn` 相同，按请求的 `resolution` 计费。

token 用量可以这样估算：（输入视频时长 + 输出视频时长）× 输出宽 × 输出高 × 帧率 ÷ 1024，实际以 `usage.completion_tokens` 为准。例如 2.0 Mini 生成 4 秒 480p 视频，用量 40,594 token，费用为 40,594 × 3.4483 ÷ 1,000,000 ≈ $0.14。

任务结束后，可以用[查询任务费用](/api-reference/tasks/cost)接口 `GET /v1/tasks/{task_id}/cost` 查看实际扣费，也可以在[账户历史](/api-reference/account/history)里查看。

## 任务状态与错误 {#status}

| `status` | 含义 | 处理方式 |
| --- | --- | --- |
| `queued` | 已接受，排队中 | 继续轮询 |
| `running` | 生成中 | 继续轮询 |
| `succeeded` | 完成 | 尽快下载 `content.video_url` |
| `failed` | 审核未通过或模型出错 | 查看 `error.message`，调整提示词或素材后重新提交 |
| `expired` | 超过 `execution_expires_after` | 重新提交 |
| `cancelled` | 开始生成前结束 | 重新提交 |

请求参数有误时提交接口直接返回错误，生成阶段的错误在轮询结果里返回。错误码和处理建议见 [Seedance 视频 · Errors](/api-reference/volcengine-contents-generations#errors)。

| 情况 | 建议 |
| --- | --- |
| `400 InvalidParameter` | 检查 `model` 名称、分辨率是否在该模型支持范围内、素材地址能否公网访问 |
| 提交时提示图片可能含真人 | 换用不含真人的图片，或改用 `-official` 模型 |
| `429 RateLimitExceeded` | 组织的视频并发或每分钟请求数已达上限，见[并发限制](/guides/concurrency-limits) |
| 成片链接打不开 | 签名链接已过期，SandBase 不保存副本，需要重新生成 |

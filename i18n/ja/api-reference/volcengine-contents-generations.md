---
i18nSource: 03c8a99319e96858
title: Seedance Video（Volcengine Ark Protocol）
description: Volcengine Ark Contents Generations タスクプロトコルを通じて Seedance 2.0 と 2.5 の動画を生成します。入力、ポーリング、課金、メディア Assets を含みます。
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Seedance の動画タスクを送信します。送信が成功すると HTTP 200 と SandBase の task id が返ります。
  groups:
    - title: リクエストボディ
      fields:
        - name: model
          type: string
          required: true
          description: "対応モデル識別子: bytedance/seedance/2.0-official または bytedance/seedance/2.5-official。"
        - name: content
          type: array
          required: true
          description: テキスト入力と任意のメディア入力。アイテムの形状はモデルによって検証されます。
        - name: duration
          type: integer
          required: false
          description: モデルにそのまま渡されます。モデルの検証が適用されます。
        - name: resolution
          type: string
          required: false
          description: モデルにそのまま渡されます。モデルの検証が適用されます。
        - name: ratio
          type: string
          required: false
          description: モデルにそのまま渡されます。モデルの検証が適用されます。
        - name: generate_audio
          type: boolean
          required: false
          description: 対応している場合は、生成された音声をリクエストします。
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

## Seedance ガイド {#seedance-guide}

Seedance は、テキスト、開始フレームと終了フレーム、さらに画像、動画、音声などのマルチモーダル参照から動画を生成します。シンプルなテキストから動画へのクリップから、視覚的な被写体、カメラの動き、サウンドトラックに従う演出付きショットまで、あらゆる用途に使用できます。

生成は非同期です。タスクを送信し、終端ステータスに達するまでポーリングします。

## モデルの選択 {#choosing-a-model}

| `model` | 最適な用途 | 出力解像度 |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | 1080p 配信および利用可能な最高出力解像度 | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | 480p または 720p で十分な場合の低コスト生成 | 480p, 720p |

どちらのモデルも同じマルチモーダル入力を受け付け、1 回のリクエスト形式で text-to-video、image-to-video、マルチモーダル参照のワークフローをサポートします。480p または 720p で要件を満たし、より低価格な विकल्पが必要な場合は `2.0-official` を選択してください。1080p が必要な場合は `2.5-official` を選択してください。

## API リファレンス {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

タスクの一覧取得、タスクのキャンセル、削除はサポートされていません。結果を取得するために、返されたタスクの `id` を保存してください。

各リクエストは、タスク作成時に使用したものと同じ API キーで認証してください:

```
Authorization: Bearer $SANDBASE_API_KEY
```

`model` の値は [モデルの選択](#choosing-a-model) にある名前のいずれかと一致している必要があります。結果の受信はポーリングがサポートされている方法です。このエンドポイントでは `callback_url` に依存しないでください。

## クイックスタート {#quickstart}

タスクを送信します:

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

`status` が `succeeded`、`failed`、`expired`、または `cancelled` になるまで、5〜10 秒ごとにその id でタスクをポーリングします:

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

生成された動画は `content.video_url` で利用できます。

## 入力ワークフローの選択 {#choose-an-input-workflow}

API は 7 つの一般的な入力ワークフローをサポートしています。`content` 内の各項目には `type` があり、項目の種類と役割の組み合わせによってワークフローが決まります:

| 目的 | `content` の組み合わせ | 使用する場面 |
| --- | --- | --- |
| テキストから動画 | Text | シーンをプロンプトだけで完全に記述できる場合 |
| 開始フレームをアニメーション化 | Text（任意）+ `first_frame` を持つ image | 最初のフレームが指定画像と一致している必要がある場合 |
| 2 つのフレーム間を遷移 | Text（任意）+ `first_frame` + `last_frame` | ショットの開始と終了を制御したい場合 |
| 視覚的参照に従う | Text（任意）+ `reference_image` を持つ image | 被写体、製品、衣装、または視覚スタイルを認識可能なまま維持したい場合 |
| 動きやカメラ言語に従う | Text（任意）+ `reference_video` を持つ video | 動き、タイミング、編集リズム、またはカメラの動きを参照クリップから得たい場合 |
| 音声参照を追加 | Text/image/video + `reference_audio` を持つ audio | 台詞、音楽、音声、またはサウンドデザインを結果に反映させたい場合 |
| 完全なマルチモーダル指示 | Text + image + video + audio の参照 | 複数のアセットで見た目、動き、音を 1 つのショットで制御したい場合 |

Audio は単独では使用できません。audio 項目を含むすべてのリクエストには、少なくとも 1 つの text、image、または video 項目も含める必要があります。

### Content 項目の形状 {#content-item-shapes}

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

`role` は、モデルがそのアセットをどのように使用するかを示します:

| アセット | `role` | 効果 |
| --- | --- | --- |
| Image | `first_frame` | 画像を開始フレームとして使用する |
| Image | `last_frame` | 画像を終了フレームとして使用する。同じリクエストに `first_frame` を含める |
| Image | `reference_image` | 被写体、構図、製品、衣装、または視覚スタイルを参照する |
| Video | `reference_video` | 動き、カメラワーク、タイミング、または編集リズムを参照する |
| Audio | `reference_audio` | 音声、台詞、音楽、またはサウンドデザインを参照する |

Image 項目は、公開 URL またはインラインの `data:image/...;base64,...` 値のいずれかを受け付けます。Video と audio の参照には、モデルがダウンロードできる公開 URL を使用してください。

`video_url` 項目を含めると、リクエストは video-to-video モードになり、トークンレートが変わります。[課金](#billing) を参照してください。

## よく使うレシピ {#common-recipes}

以下の例はリクエストボディを示しています。[クイックスタート](#quickstart) に示した create-task エンドポイントへ、いずれかを送信してください。

### 開始フレームをアニメーション化する {#animate-a-first-frame}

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

### 開始フレームから終了フレームへの遷移を作成する {#create-a-first-to-last-frame-transition}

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

### 画像、動画、音声の参照でショットを演出する {#direct-a-shot-with-image-video-and-audio-references}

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

プロンプトを使って各参照に明確な役割を割り当ててください。たとえば、「画像の製品外観を維持し、動画のカメラ移動を使い、音声のテンポに従う」といった具合です。これは、すべてのアセットに結果全体を制御させようとするよりも信頼性が高くなります。

## 効果的なプロンプトの書き方 {#writing-an-effective-prompt}

実用的なプロンプトは、通常次の順序に従います:

1. **Subject** — ショットに誰または何が登場するか。
2. **Action** — 何が変化するか、または動くか。
3. **Scene** — 場所、時刻、天候、周囲の詳細。
4. **Visual style** — cinematic、documentary、product commercial、animation など。
5. **Camera** — フレーミング、レンズの質感、カメラの動き、カット。
6. **Sound** — `generate_audio` が有効な場合の台詞、環境音、音楽、または効果音。

何を安定させる必要があるかを明確にしてください。たとえば、「製品ラベルは読みやすいままにする、カメラはゆっくり 1 回だけ押し寄る、シーンの切り替えはなし、自然な室内音」といった具合です。複数の参照がある場合は、それぞれからどの視覚的または動きの特性を取り入れるかを説明してください。
## 出力オプション {#output-options}

| Parameter | Type | Default | Values |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` は `1080p` をサポートしません |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` は入力とプロンプトから比率を選択します |
| `duration` | integer | `5` | 4〜15秒、またはモデルにサポート範囲内で選択させるには `-1` |
| `generate_audio` | boolean | `true` | 同期した音声、効果音、BGM を生成します |
| `seed` | integer | `-1` | `-1` から `2^32-1`。同じプロンプトと seed でも、同一ではなく類似した出力になります |
| `watermark` | boolean | `false` | 右下に AI 生成のウォーターマークを追加します |
| `tools` | array | `[]` | `[{"type": "web_search"}]` により、ショットの計画中に web search を有効にします |

### タスク制御 {#task-control}

| Parameter | Type | Default | Notes |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | タスクのタイムアウト（秒）。3600 から 259200 まで。これを過ぎたタスクは `expired` になります |
| `service_tier` | string | `default` | これらのモデルは `flex` をサポートしません |
| `safety_identifier` | string | — | エンドユーザーの識別子（不透明）。最大 64 文字。生の個人データではなくハッシュを送信してください |

### フレームサイズ {#frame-size}

`resolution` と `ratio` を組み合わせると、ピクセル寸法が決まります:

| Resolution | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## タスクのステータス {#task-status}

| `status` | 意味 | 対応 |
| --- | --- | --- |
| `queued` | 受理済み、開始待ち | 5〜10秒ごとにポーリングを続ける |
| `running` | 生成中 | ポーリングを続ける |
| `succeeded` | 完了 | `content.video_url` をダウンロードする |
| `failed` | コンテンツレビューで拒否された、またはモデルでエラーが発生した | `error.message` を読む。再試行前にプロンプトを調整する |
| `expired` | `execution_expires_after` を超過して実行された | もう一度送信する |
| `cancelled` | 生成開始前に終了した | もう一度送信する |

### タスクフィールド {#task-fields}

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | 送信時に返されるタスク id |
| `model` | string | 送信した `model` の値 |
| `status` | string | 上記参照 |
| `created_at` | integer | Unix 秒 |
| `updated_at` | integer | Unix 秒。タスク完了までは `created_at` と同じ |
| `content` | object | タスクが成功するまで空。生成された `video_url` を含む |
| `usage` | object | トークン数。 [Billing](#billing) を参照 |
| `error` | object | `failed` と `expired` の場合に存在。`code` と `message` を含む |

### Python の完全なフロー {#complete-python-flow}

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

## Billing {#billing}

これらのモデルは `usage.completion_tokens` に基づいて課金され、タスク完了時に報告されます。トークン単価は 2 つの
要素によって決まります:

- **入力に video が含まれるかどうか。** `content` アイテムの型が `video_url` である video-to-video リクエストは、
  text-to-video より低いレートで課金されます。
- **出力解像度。** `2.5-official` では、1080p は 480p と 720p より高く課金されます。`2.0-official` のレートは解像度によって変わりません。

`usage` は `completion_tokens` と `total_tokens` を報告し、現在は両者が同じです。タスク実行中は空です。
実際の請求額は [account history](/api-reference/account/history) を参照し、現在の料金は
[pricing guide](/guides/billing) を参照してください。

## エラー {#errors}

無効なリクエストは即座にエラーを返します。生成時のエラーは、ポーリング後にタスク内に表示されます。どちらも
機械可読な `code` と、人間可読な `message` を持つ `error` オブジェクトを使用します:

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

一般的な復旧手順:

| Result | 試すこと |
| --- | --- |
| `400 InvalidParameter` | モデル名、必須コンテンツ、roles、resolution、duration、asset URLs を確認する |
| コンテンツレビューエラーでタスクの status が `failed` | もう一度送信する前に、プロンプトを書き直すか、フラグが付いた参照 asset を置き換える |
| タスクの status が `expired` | 新しいタスクを送信する。高解像度または長いクリップでは、`execution_expires_after` を長くすることを検討する |
| `429 RateLimitExceeded` | 組織が video の同時実行上限、または 1 分あたりの上限に達しました。[Concurrency limits](/guides/concurrency-limits) を参照してください。実行中のタスクが完了するのを待つか、指数バックオフで再試行してください |
| `503 ServiceUnavailable` | 少し待ってから同じリクエストを再試行する |
## 登録済みメディア Assets の使用 {#use-registered-media-assets}

SandBase は、`/v1/assets` で公式互換の Asset プロトコルを公開しています。Asset リクエストと返される `asset://`
参照は公式プロトコルに従い、その参照はネイティブの ByteDance Contents
Generations リクエスト内で変更されずにそのまま渡されます。`bytedance/seedance/2.5-official` と `bytedance/seedance/2.0-official` の両方が、通常は公開 HTTP(S) URL を受け付ける場所でこの参照を受け付けます。

完全なワークフローは次のとおりです。

1. `POST /v1/assets` で到達可能なメディア URL を登録します。
2. プロバイダーが Asset を使用可能だと報告するまで `GET /v1/assets/{external_id}` を照会します。
3. 返された `asset_url` を Seedance の `content` アイテムに入れて生成タスクを送信します。

### 公式互換 Asset 操作 {#official-compatible-asset-operations}

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/v1/assets` | 到達可能なメディア URL を登録し、公式互換の `asset://` 参照を受け取る |
| `GET` | `/v1/assets/{external_id}` | プロバイダーの状態を読み取り、現在のプレビュー/ダウンロード URL を取得する |

公開 API は現在、登録と参照取得のみを公開しています。Asset グループ、一覧表示、名前変更、更新、削除は
公開操作ではありません。Assets は API キーに関連付けられた組織に属します。

### ステップ 1: Asset を登録する {#step-1-register-the-asset}

到達可能な URL を `POST /v1/assets` に送信します。`asset_type` は大文字小文字を区別し、`Image`、`Video`、または `Audio` でなければなりません。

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

レスポンスから `asset_url` を保存します。

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

`asset://` の後ろの値が、公式互換の参照取得操作で使われる `external_id` です。

### ステップ 2: 準備完了を確認する {#step-2-check-readiness}

`asset://` プレフィックスを付けずに、`external_id` で Asset を照会します。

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

`status` は厳密な列挙型ではなく、プロバイダーが提供する開放的な値として扱ってください。生成タスクを送信する前に、プロバイダーが使用可能な状態を報告するまで待ちます。一般的な準備完了値は `Active` です。`download_url` はプロバイダー管理であり、処理中は空になることがあります。現在のプレビュー URL が必要なときは、Asset を再度照会してください。Seedance リクエストでは、`download_url` をコピーするのではなく、永続的な `asset_url` を使い続けてください。

### ステップ 3: Asset を使って生成する {#step-3-generate-with-the-asset}

メディアタイプに一致する URL フィールドに `asset_url` を配置します。この例では、登録済みの画像を視覚的
参照として使用します。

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

作成レスポンスはタスク `id` を返します。選択したモデルページで説明されているように、
`GET /api/v3/contents/generations/tasks/{task_id}` をポーリングします。

### content アイテムと role を選択する {#choose-the-content-item-and-role}

| Asset type | `content[].type` | URL field | Supported role | Use it for |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | この正確なフレームから動画を開始する |
| Image | `image_url` | `image_url.url` | `last_frame` | このフレームで終了する; 同じリクエストに `first_frame` を含める |
| Image | `image_url` | `image_url.url` | `reference_image` | 被写体、製品、構図、衣装、または視覚スタイルを維持する |
| Video | `video_url` | `video_url.url` | `reference_video` | 動き、タイミング、カメラワーク、または編集リズムに従う |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | 音声、会話、音楽、またはサウンドデザインに従う |

Audio を唯一の入力にはできません。`reference_audio` Asset をテキスト、画像、または動画と組み合わせてください。`video_url` を
含むリクエストはすべて video-to-video の課金レートを使用します。

#### Video Asset の例 {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Audio Asset の例 {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### 直接 URL か `asset://` 参照か？ {#direct-url-or-asset-reference}

| Input | Best when | Trade-off |
| --- | --- | --- |
| Public HTTP(S) URL | メディアがすでにホストされており、1回だけ使用する場合 | 最も速い方法ですが、タスク送信中およびプロバイダー取得中も URL が到達可能である必要があります |
| `asset://` reference | 公式 Asset プロトコルを通じてメディアを再利用する場合 | 登録/準備完了のステップが追加されますが、その後の Seedance タスクで使える永続的な参照が得られます |

リクエストパラメータ、ポーリング、タスク状態、課金については、上記の [Seedance ガイド](#seedance-guide) を参照してください。

## 公式 ByteDance リソース {#official-bytedance-resources}
- [Seedance 動画生成ドキュメント](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [Create contents generation task API](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Seedance 2.0 プロンプトガイド](https://www.volcengine.com/docs/82379/2222480?lang=en)
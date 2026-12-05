---
i18nSource: 71e403bb2535d68a
title: MAGI-2 Video (/v1/run, Ark および Sand AI ネイティブ API)
description: SandBase の /v1/run、Sand AI の Ark 互換 API、または Sand AI のネイティブ API を使って、入力、ポーリング、エラー、課金付きで MAGI-2 動画を生成します。
aside: false
outline: false
apiReference:
  title: MAGI-2 Video
  operation: Video
  method: POST
  path: /v2/generations
  description: Sand AI のネイティブ形式で MAGI-2 の生成を送信します。送信が成功すると HTTP 202 と生成 ID が返ります。
  groups:
    - title: リクエスト本文
      fields:
        - name: model
          type: string
          required: true
          description: magi-2.
        - name: parts
          type: array
          required: true
          description: text アイテムはちょうど 1 つ、加えて reference_image は最大 10 件、reference_video は最大 5 件、reference_audio は最大 5 件まで。
        - name: duration
          type: integer
          required: true
          description: 出力の長さを秒単位の整数で指定します。4 〜 30。
        - name: aspectRatio
          type: string
          required: true
          description: 21:9、16:9、4:3、1:1、3:4、または 9:16。
        - name: resolution
          type: string
          required: false
          description: 1080p のみ。省略、null、または空欄の場合は 1080p になります。
        - name: generateAudio
          type: boolean
          required: false
          description: ネイティブ音声トラック。既定は true です。
        - name: enhancePrompt
          type: boolean
          required: false
          description: プロンプト拡張のオン/オフ。省略するとモデルの既定値を使用します。
        - name: seed
          type: integer
          required: false
          description: ランダムシードは省略または -1。0 〜 4294967295 で固定できます。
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

## MAGI-2 ガイド {#magi-2-guide}

Sand AI の MAGI-2 は、テキスト、最初と最後のフレーム、または参照画像、動画、音声から、4〜30秒の1080p動画を生成し、対話、効果音、音楽も映像と同時に生成します。

生成は非同期です。リクエストを送信し、終端ステータスに達するまでポーリングします。以下の3つの API はすべて同じモデルを実行し、同じ動画を生成し、料金も同じです。

## API を選ぶ {#choose-an-api}

| | `/v1/run` | Ark 互換 API | Sand AI ネイティブ API |
| --- | --- | --- | --- |
| 作成 | `POST /v1/run` | `POST /api/v3/contents/generations/tasks` | `POST /v2/generations` |
| 取得 | `GET /v1/run/{id}` | `GET /api/v3/contents/generations/tasks/{id}` | `GET /v2/generations/{id}` |
| `model` | `sandai/magi-2` | `magi-2` | `magi-2` |
| リクエスト本文 | フラットなフィールド | `content` 配列 | `parts` 配列 |
| 入力 | テキスト、最初と最後のフレーム、参照 | テキスト、最初と最後のフレーム、参照 | テキストと参照 |
| 動画 URL | `outputs[0].url` | `content.video_url` | `output.videoUrl` |
| 最適な用途 | 新しい統合や、他の SandBase モデルを呼び出すアプリ | Sand AI の Ark API または Ark SDK 向けに書かれたコード | Sand AI のネイティブ API 向けに書かれたコード |

Sand AI 向けに書かれたコードでは、新しいベース URL と SandBase API キーだけが必要です。

| API | Sand AI ベース URL | SandBase ベース URL |
| --- | --- | --- |
| Ark 互換 API | `https://api.sand.ai/compatible/ark/api/v3` | `https://api.sandbase.ai/api/v3` |
| ネイティブ API | `https://api.sand.ai` | `https://api.sandbase.ai` |

`sandai/magi-2` は、すべての API で 1 つのプロバイダー上で実行されます。あるプロバイダーが利用できないときに別のプロバイダーへ切り替える必要がある場合は、`/v1/run` でモード別モデル `sandai/magi-2/text-to-video`、`sandai/magi-2/image-to-video`、`sandai/magi-2/reference-to-video` を呼び出してください。

## 入力 {#inputs}

動画の指示方法を 1 つ選びます。

| 入力 | `/v1/run` | Ark `content` | ネイティブ `parts` |
| --- | --- | --- | --- |
| テキスト | `prompt` | `{"type": "text"}` | `{"type": "text"}`（常にちょうど 1 つ） |
| 最初のフレーム | `image` | `role: first_frame` の `image_url` | 利用不可 |
| 最後のフレーム | `end_image`（最初のフレームが必要） | `role: last_frame` の `image_url` | 利用不可 |
| 参照画像、最大 10 枚 | `images` | `role: reference_image` の `image_url` | `image.url` を持つ `reference_image` |
| 参照動画、最大 5 本 | `videos` | `role: reference_video` の `video_url` | `video.url` を持つ `reference_video` |
| 参照音声、最大 5 件 | `audios` | `role: reference_audio` の `audio_url` | `audio.url` を持つ `reference_audio` |

フレームと参照は 1 回のリクエストで組み合わせられません。参照動画と音声はそれぞれ 2〜30秒で、合計 30 秒までです。メディアは公開 HTTPS URL である必要があります。Ark と `/v1/run` API は画像と音声について `data:` URL も受け付けます。アップロードされた Sand AI のアセット ID（`assetId`、`asset://`）は SandBase ではサポートされません。

共通の出力オプション: `duration`（4〜30、秒単位で課金）、アスペクト比（`aspect_ratio`、`ratio`、または `aspectRatio`: 21:9、16:9、4:3、1:1、3:4、9:16）、解像度は `1080p` のみ、ネイティブ音声はデフォルトで有効（`generate_audio` / `generateAudio`）、および任意の seed。

## クイックスタート: /v1/run {#quickstart-v1-run}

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

`pending` と `running` はポーリングを継続することを意味します。`completed` になったら `outputs[0].url` をダウンロードします。`failed` は終端です。

## クイックスタート: Ark 互換 API {#quickstart-ark-compatible-api}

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

`duration` と `ratio` は必須で、トップレベルフィールドとして、または `--rt 16:9 --dur 5` のようなプロンプト接尾辞として指定できます。`GET /api/v3/contents/generations/tasks/{id}` をポーリングします。`queued` と `running` はポーリング継続を意味し、`succeeded` になったら `content.video_url` をダウンロードします。`failed`、`expired`、`cancelled` は終端です。リクエストとレスポンスは [Sand AI's Ark compatibility documentation](https://platform.sand.ai/docs/ark-generations/) に従います。

## クイックスタート: Sand AI ネイティブ API {#quickstart-sand-ai-native-api}

このページのリクエストで生成を作成し（上の API リファレンスを参照）、その後取得します。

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

5 つのフィールドは常に存在します。`queued` と `processing` はポーリング継続を意味し、`succeeded` になったら `output.videoUrl` をダウンロードします。`failed` と `canceled` は終端で、失敗した生成には `error.code`（`generation_failed`、`generation_timeout`、または `content_policy_violation`）と `error.message` が含まれます。所有する組織の任意の API キーで生成を取得できます。

リクエストは Sand AI のドキュメントどおりに検証されます。未知のフィールド（`watermark` を含み、`false` であっても）、`role`、重複キー、`resolution` 以外の `null` 値は `400 invalid_parameter` を返し、`details` にフィールドパスが含まれます。たとえば `{"parts[1].image.url": "..."}` です。リクエストとレスポンスは [Sand AI's native API documentation](https://platform.sand.ai/docs/create-generation/) に従います。

## エラー {#errors}

| HTTP | Ark 互換 API | ネイティブ API | 意味 |
| --- | --- | --- | --- |
| 400 | `InvalidParameter` / `MissingParameter` | `invalid_parameter`, `invalid_request`, `model_not_supported`, `invalid_image_url`, `invalid_media_url` | リクエストを修正してください |
| 400 / 402 | `InsufficientBalance` (400) または `PermissionDenied` (402) | `insufficient_credits` (400) | クレジットを追加するか、API キーの利用上限を引き上げてください |
| 401 | `AuthenticationError` | `invalid_api_key` | API キーを確認してください |
| 403 | `PermissionDenied` / `AccessDenied` | `permission_denied`, `organization_banned` | そのアカウントはまだこのモデルを使用できないか、キーに制限があります |
| 404 | `ResourceNotFound` | `generation_not_found` | ID が不明、または他人の所有物です |
| 429 | `RateLimitExceeded` | `rate_limit_exceeded` | 速度を落とすか、実行中の生成が終わるまで待ってください |
| 5xx | `InternalServiceError` | `internal_error`, `service_unavailable` | バックオフ付きで読み取りを再試行してください。作成リクエストは自動で再送しないでください |

MAGI-2 は有料モデルです。組織は最初のチャージ後に呼び出せます。失敗した生成は課金されません。

## 課金 {#billing}

出力動画 1 秒あたり $0.08、ネイティブ音声込みです。4 秒は $0.32、5 秒は $0.40、30 秒は $2.40 です。料金はすべての API で同じです。

## Sand AI からの違い {#differences-from-sand-ai}

- 生成 ID とタスク ID は 10 進整数ではなく UUID 文字列です。不透明な文字列として扱ってください。
- 動画 URL は SandBase に保存され、有効期限が切れないため、`urlExpiresAt` は `null` です（Sand AI は 60 分の署名付き URL を返します）。
- レート制限と同時実行数は Sand AI のデフォルトではなく、SandBase の組織に従います。
- アップロードされた Sand AI のアセット（`POST /v1/assets`、`assetId`、`asset://`）はサポートされません。公開 HTTPS URL を渡してください。
- ほとんどのメディアのダウンロード失敗やモデレーション失敗は、作成リクエストのエラーではなく、生成実行時に `failed` として表面化します。
- ネイティブ API のリクエスト本文は 4 MiB に制限されています。
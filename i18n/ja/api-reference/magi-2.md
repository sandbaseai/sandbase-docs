---
i18nSource: c0b53ac2a34efc67
title: MAGI-2 Video (/v1/run, Ark と Sand AI のネイティブ API)
description: SandBase の /v1/run、Sand AI の Ark 互換 API、または Sand AI のネイティブ API を使って、入力、ポーリング、エラー、課金を含む MAGI-2 動画を生成します。
aside: false
outline: false
apiReference:
  title: MAGI-2 Video
  operation: Video
  method: POST
  path: /v2/generations
  description: Sand AI のネイティブ形式で MAGI-2 の生成を送信します。送信が成功すると HTTP 202 と generation id が返ります。
  groups:
    - title: Request body
      fields:
        - name: model
          type: string
          required: true
          description: magi-2.
        - name: parts
          type: array
          required: true
          description: text アイテムは 1 つのみ、加えて reference_image は最大 10 件、reference_video は最大 5 件、reference_audio は最大 5 件まで。
        - name: duration
          type: integer
          required: true
          description: 出力の長さを秒単位で指定します。4 から 30 まで。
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
          description: ネイティブ音声トラック。デフォルトは true です。
        - name: enhancePrompt
          type: boolean
          required: false
          description: プロンプト強化のオン/オフ。省略するとモデルのデフォルトを使用します。
        - name: seed
          type: integer
          required: false
          description: ランダムシードは省略または -1。0 から 4294967295 で固定できます。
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

生成は非同期です。リクエストを送信し、その後、終端ステータスに達するまでポーリングします。以下の3つの API はすべて同じモデルを実行し、同じ動画を生成し、同じ料金です。

## API を選ぶ {#choose-an-api}

| | `/v1/run` | Ark 互換 API | Sand AI ネイティブ API |
| --- | --- | --- | --- |
| 作成 | `POST /v1/run` | `POST /api/v3/contents/generations/tasks` | `POST /v2/generations` |
| 取得 | `GET /v1/run/{id}` | `GET /api/v3/contents/generations/tasks/{id}` | `GET /v2/generations/{id}` |
| `model` | `sandai/magi-2` | `magi-2` | `magi-2` |
| リクエスト本文 | フラットなフィールド | `content` 配列 | `parts` 配列 |
| 入力 | テキスト、最初と最後のフレーム、参照 | テキスト、最初と最後のフレーム、参照 | テキストと参照 |
| 動画 URL | `outputs[0].url` | `content.video_url` | `output.videoUrl` |
| 最適な用途 | 新規の統合や、他の SandBase モデルを呼び出すアプリ | Sand AI の Ark API または Ark SDK 向けに書かれたコード | Sand AI のネイティブ API 向けに書かれたコード |

メディアを HTTPS URL のみで渡す Sand AI 向けのコードでは、新しいベース URL と SandBase API キーだけが必要です。

| API | Sand AI ベース URL | SandBase ベース URL |
| --- | --- | --- |
| Ark 互換 API | `https://api.sand.ai/compatible/ark/api/v3` | `https://api.sandbase.ai/api/v3` |
| ネイティブ API | `https://api.sand.ai` | `https://api.sandbase.ai` |

`sandai/magi-2` は、どの API でも 1 つのプロバイダー上で実行されます。利用不可になったときに別のプロバイダーへ切り替える必要がある場合は、`/v1/run` のモード別モデル `sandai/magi-2/text-to-video`、`sandai/magi-2/image-to-video`、`sandai/magi-2/reference-to-video` を呼び出してください。

## 入力 {#inputs}

動画を指示する方法を 1 つ選んでください。

| 入力 | `/v1/run` | Ark `content` | ネイティブ `parts` |
| --- | --- | --- | --- |
| テキスト | `prompt` | `{"type": "text"}` | `{"type": "text"}`（常にちょうど 1 つ） |
| 最初のフレーム | `image` | `role: first_frame` の `image_url` | 利用不可 |
| 最後のフレーム | `end_image`（最初のフレームが必要） | `role: last_frame` の `image_url` | 利用不可 |
| 参照画像、最大 10 枚 | `images` | `role: reference_image` の `image_url` | `image.url` を持つ `reference_image` |
| 参照動画、最大 5 本 | `videos` | `role: reference_video` の `video_url` | `video.url` を持つ `reference_video` |
| 参照音声、最大 5 件 | `audios` | `role: reference_audio` の `audio_url` | `audio.url` を持つ `reference_audio` |

フレームと参照は 1 つのリクエストで組み合わせることはできません。メディアは公開 HTTPS URL です。Ark と `/v1/run` API は画像と音声について `data:` URL も受け付けます。
アップロードされた Sand AI のアセット ID（`assetId`、`asset://`）は SandBase ではサポートされていません。

共通の出力オプション: `duration`（4〜30、秒単位で課金）、アスペクト比（`aspect_ratio`、`ratio`、または `aspectRatio`:
21:9、16:9、4:3、1:1、3:4、9:16）、解像度は `1080p` のみ、ネイティブ音声はデフォルトで有効（`generate_audio` /
`generateAudio`）、および任意の seed。

### メディアの制限 {#media-limits}
| 入力 | 形式 | 1 ファイルあたり | 1 リクエストあたり |
| --- | --- | --- | --- |
| プロンプト | テキスト | 最大 15,000 文字 | 最大 1 つ |
| 画像 | JPEG、PNG、WebP、BMP、TIFF、GIF、HEIC、HEIF | 30,000,000 バイト未満。1 辺最大 16,384 ピクセル、合計最大 67,108,864 ピクセル | 参照画像は最大 10 枚、または最初のフレーム（最後のフレームは任意） |
| 動画 | MP4 または MOV、映像コーデックは H.264 または H.265。音声トラックは任意で AAC または MP3（MOV は PCM も可） | 最大 200,000,000 バイト、2〜30秒 | 最大 5 本、合計最大 30秒 |
| 音声 | MP3 または WAV | 最大 15,000,000 バイト、2〜30秒 | 最大 5 件、合計最大 30秒 |

長さはファイルから実測されるため、30.2秒や 1.9秒のクリップは拒否されます。2〜30秒に収まるようにトリミングしてください。
動画の音声トラックが Opus など上記以外のコーデックの場合、映像が H.264 でも拒否されます。音声の合計には参照音声だけが
数えられ、参照動画に含まれる音声は数えられません。メディア URL は Cookie、追加ヘッダー、ログインなしでダウンロードでき、
長さは最大 8,192 文字である必要があります。

15,000 文字を超えるプロンプトはリクエスト作成時に拒否されます（`400`）。ほとんどのメディア制限はファイルをダウンロード
してから確認するため、生成の実行時にチェックされます。その場合、生成は `failed` で終了し、メッセージに問題の内容が示され、
課金はされません。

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

`pending` と `running` は、ポーリングを継続することを意味します。`completed` になったら、`outputs[0].url` をダウンロードします。`failed` は終端です。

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

`duration` と `ratio` は必須で、トップレベルのフィールドとして、または `--rt 16:9 --dur 5` のようなプロンプト接尾辞として指定します。`GET /api/v3/contents/generations/tasks/{id}` をポーリングします。`queued` と `running` はポーリング継続を意味し、`succeeded` になったら `content.video_url` をダウンロードします。`failed`、`expired`、`cancelled` は終端です。リクエストとレスポンスは
[Sand AI の Ark 互換ドキュメント](https://platform.sand.ai/docs/ark-generations/) に従います。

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

5 つのフィールドは常に存在します。`queued` と `processing` はポーリング継続を意味し、`succeeded` になったら `output.videoUrl` をダウンロードします。`failed` と `canceled` は終端で、失敗した生成には `error.code`
（`generation_failed`、`generation_timeout`、または `content_policy_violation`）と `error.message` が含まれます。所有する組織の API キーであれば、どれでも生成を取得できます。

リクエストは Sand AI のドキュメントどおりに検証されます。未知のフィールド（`watermark` を含み、`false` であっても）、`role`、および `resolution` 以外の `null` 値は、`details` にフィールドパスを含む `400 invalid_parameter` を返します。たとえば
`{"parts[1].image.url": "..."}` です。JSON オブジェクトではない本文、またはキーの重複がある本文は `400 invalid_request` を返します。リクエストとレスポンスは
[Sand AI のネイティブ API ドキュメント](https://platform.sand.ai/docs/create-generation/) に従います。

## エラー {#errors}

| HTTP | Ark 互換 API | ネイティブ API | 意味 |
| --- | --- | --- | --- |
| 400 | `InvalidParameter` / `MissingParameter` | `invalid_parameter`, `invalid_request`, `model_not_supported`, `invalid_image_url`, `invalid_media_url` | リクエストを修正してください |
| 400 / 402 | `InsufficientBalance` (400) または `PermissionDenied` (402) | `insufficient_credits` (400) | クレジットを追加してください |
| 403 / 400 | `PermissionDenied` (403) | `insufficient_credits` (400, create only) | API キーが利用上限に達しました。Console で引き上げてください |
| 401 | `AuthenticationError` | `invalid_api_key` | API キーを確認してください |
| 403 | `PermissionDenied` / `AccessDenied` | `permission_denied`, `organization_banned` | アカウントはまだこのモデルを使用できないか、キーに制限があります |
| 404 | `ResourceNotFound` | `generation_not_found` | 不明な id、または他人が所有しています |
| 429 | `RateLimitExceeded` | `rate_limit_exceeded` | 速度を落とすか、実行中の生成が終わるまで待ってください |
| 5xx | `InternalServiceError`, `ServiceUnavailable` | `internal_error`, `service_unavailable` | 読み取りはバックオフ付きで再試行してください。作成を自動で再送信しないでください |

MAGI-2 は有料モデルです。組織は最初のチャージ後に呼び出せます。失敗した生成は課金されません。

## 課金 {#billing}

出力動画 1 秒あたり $0.08、ネイティブ音声込みです。4秒は $0.32、5秒は $0.40、30秒は $2.40 です。料金はどの API でも同じです。
## Sand AI との違い {#differences-from-sand-ai}

- Generation と task の ID は UUID 文字列であり、10進整数ではありません。これらは不透明な文字列として扱い、整数として解析しないでください。
- 動画 URL は SandBase に保存され、有効期限が切れないため、`urlExpiresAt` は `null` です（Sand AI は 60 分の署名付き URL を返します）。
- レート制限と同時実行数は、Sand AI のデフォルトではなく、あなたの SandBase 組織に従います。
- アップロードされた Sand AI のアセット（`POST /v1/assets`、`assetId`、`asset://`）はサポートされていません。公開 HTTPS URL を渡してください。すでに HTTPS URL を使用しているリクエストは変更なしで動作します。
- 参照メディアは種類ごとにグループ化されてモデルに送信されます（画像、次に動画、次に音声）。各種類内の順序は保持されますが、種類間の相対順序は保持されません。
- ほとんどのメディアのダウンロード失敗やモデレーション失敗は、create リクエストのエラーとしてではなく、generation の実行時に `failed` な generation として表面化します。
- ネイティブ API のリクエスト本文は 4 MiB に制限されています。
---
i18nSource: c0b53ac2a34efc67
title: MAGI-2 Video (/v1/run, Ark 및 Sand AI 네이티브 API)
description: SandBase의 /v1/run, Sand AI의 Ark 호환 API 또는 Sand AI의 네이티브 API를 통해 입력, 폴링, 오류 및 요금 정보를 포함해 네이티브 오디오가 있는 MAGI-2 비디오를 생성합니다.
aside: false
outline: false
apiReference:
  title: MAGI-2 Video
  operation: Video
  method: POST
  path: /v2/generations
  description: Sand AI의 네이티브 형식으로 MAGI-2 생성을 제출합니다. 성공적으로 제출되면 HTTP 202와 생성 ID를 반환합니다.
  groups:
    - title: 요청 본문
      fields:
        - name: model
          type: string
          required: true
          description: magi-2.
        - name: parts
          type: array
          required: true
          description: 텍스트 항목 1개와 reference_image 최대 10개, reference_video 최대 5개, reference_audio 최대 5개까지 허용됩니다.
        - name: duration
          type: integer
          required: true
          description: 전체 초 단위의 출력 길이, 4~30.
        - name: aspectRatio
          type: string
          required: true
          description: 21:9, 16:9, 4:3, 1:1, 3:4 또는 9:16.
        - name: resolution
          type: string
          required: false
          description: 1080p만 지원합니다. 생략, null 또는 빈 값은 1080p를 의미합니다.
        - name: generateAudio
          type: boolean
          required: false
          description: 네이티브 오디오 트랙입니다. 기본값은 true입니다.
        - name: enhancePrompt
          type: boolean
          required: false
          description: 프롬프트 향상 사용 여부입니다. 모델 기본값을 사용하려면 생략하세요.
        - name: seed
          type: integer
          required: false
          description: 랜덤 시드는 생략하거나 -1을 사용하세요. 0~4294967295는 고정값입니다.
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

## MAGI-2 가이드 {#magi-2-guide}

Sand AI의 MAGI-2는 텍스트, 첫 프레임과 마지막 프레임, 또는 참조 이미지, 비디오 및 오디오로부터 4초에서 30초 길이의 1080p 비디오를 생성하며, 대사, 음향 효과, 음악도 영상과 함께 생성합니다.

생성은 비동기식입니다. 요청을 제출한 다음, 최종 상태에 도달할 때까지 폴링합니다. 아래의 세 가지 API는 모두 동일한 모델을 실행하고, 동일한 비디오를 만들며, 비용도 같습니다.

## API 선택 {#choose-an-api}

| | `/v1/run` | Ark 호환 API | Sand AI 네이티브 API |
| --- | --- | --- | --- |
| 생성 | `POST /v1/run` | `POST /api/v3/contents/generations/tasks` | `POST /v2/generations` |
| 조회 | `GET /v1/run/{id}` | `GET /api/v3/contents/generations/tasks/{id}` | `GET /v2/generations/{id}` |
| `model` | `sandai/magi-2` | `magi-2` | `magi-2` |
| 요청 본문 | 평면 필드 | `content` 배열 | `parts` 배열 |
| 입력 | 텍스트, 첫 프레임과 마지막 프레임, 참조 | 텍스트, 첫 프레임과 마지막 프레임, 참조 | 텍스트와 참조 |
| 비디오 URL | `outputs[0].url` | `content.video_url` | `output.videoUrl` |
| 가장 적합한 용도 | 다른 SandBase 모델을 호출하는 새 통합 및 앱 | Sand AI의 Ark API 또는 Ark SDK용으로 작성된 코드 | Sand AI의 네이티브 API용으로 작성된 코드 |

미디어를 HTTPS URL로만 전달하는 Sand AI용 코드는 새 base URL과 SandBase API key만 있으면 됩니다:

| API | Sand AI base URL | SandBase base URL |
| --- | --- | --- | --- |
| Ark 호환 API | `https://api.sand.ai/compatible/ark/api/v3` | `https://api.sandbase.ai/api/v3` |
| 네이티브 API | `https://api.sand.ai` | `https://api.sandbase.ai` |

`sandai/magi-2`는 모든 API에서 하나의 provider에서 실행됩니다. 하나의 provider를 사용할 수 없을 때 다른 provider로 전환해야 한다면, `/v1/run`에서 모드별 모델을 호출하세요: `sandai/magi-2/text-to-video`, `sandai/magi-2/image-to-video` 및
`sandai/magi-2/reference-to-video`.

## 입력 {#inputs}

비디오를 안내할 방법을 하나 선택하세요:

| 입력 | `/v1/run` | Ark `content` | 네이티브 `parts` |
| --- | --- | --- | --- |
| 텍스트 | `prompt` | `{"type": "text"}` | `{"type": "text"}` (항상 정확히 하나) |
| 첫 프레임 | `image` | `role: first_frame`가 있는 `image_url` | 사용할 수 없음 |
| 마지막 프레임 | `end_image` (첫 프레임이 필요함) | `role: last_frame`가 있는 `image_url` | 사용할 수 없음 |
| 참조 이미지, 최대 10개 | `images` | `role: reference_image`가 있는 `image_url` | `image.url`이 있는 `reference_image` |
| 참조 비디오, 최대 5개 | `videos` | `role: reference_video`가 있는 `video_url` | `video.url`이 있는 `reference_video` |
| 참조 오디오, 최대 5개 | `audios` | `role: reference_audio`가 있는 `audio_url` | `audio.url`이 있는 `reference_audio` |

프레임과 참조는 하나의 요청에서 함께 사용할 수 없습니다. 미디어는 공개 HTTPS URL이어야 하며, Ark 및 `/v1/run` API는 이미지와 오디오에 대해 `data:` URL도 허용합니다.
업로드된 Sand AI asset ID(`assetId`, `asset://`)는 SandBase에서 지원되지 않습니다.

공통 출력 옵션: `duration`(4에서 30, 초당 과금), 화면 비율(`aspect_ratio`, `ratio` 또는 `aspectRatio`:
21:9, 16:9, 4:3, 1:1, 3:4, 9:16), 해상도는 `1080p`만 지원, 기본적으로 네이티브 오디오 활성화(`generate_audio` /
`generateAudio`), 그리고 선택적 seed.

### 미디어 제한 {#media-limits}
| 입력 | 형식 | 파일당 | 요청당 |
| --- | --- | --- | --- |
| 프롬프트 | 텍스트 | 최대 15,000자 | 최대 1개 |
| 이미지 | JPEG, PNG, WebP, BMP, TIFF, GIF, HEIC, HEIF | 30,000,000바이트 미만, 한 변 최대 16,384픽셀, 총 최대 67,108,864픽셀 | 참조 이미지 최대 10개, 또는 첫 프레임(마지막 프레임은 선택 사항) |
| 비디오 | MP4 또는 MOV, 비디오 코덱 H.264 또는 H.265, 오디오 트랙은 선택 사항이며 AAC 또는 MP3(MOV는 PCM도 가능) | 최대 200,000,000바이트, 2초에서 30초 | 최대 5개, 총 최대 30초 |
| 오디오 | MP3 또는 WAV | 최대 15,000,000바이트, 2초에서 30초 | 최대 5개, 총 최대 30초 |

길이는 파일에서 실제로 측정하므로 30.2초나 1.9초짜리 클립은 거부됩니다. 2초에서 30초 사이로 잘라 주세요. 비디오의
오디오 트랙이 Opus 등 위 표에 없는 코덱이면 영상이 H.264여도 거부됩니다. 오디오 총합에는 참조 오디오만 포함되며, 참조
비디오 안의 소리는 포함되지 않습니다. 미디어 URL은 쿠키, 추가 헤더, 로그인 없이 다운로드할 수 있어야 하고 길이는 최대
8,192자입니다.

15,000자를 넘는 프롬프트는 요청을 생성할 때 거부됩니다(`400`). 대부분의 미디어 제한은 파일을 먼저 다운로드해야 하므로
생성이 실행될 때 확인됩니다. 이 경우 생성은 `failed`로 끝나고, 메시지에 문제가 설명되며, 과금되지 않습니다.

## 빠른 시작: /v1/run {#quickstart-v1-run}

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

`pending` 및 `running`은 계속 폴링하라는 의미입니다. `completed`가 되면 `outputs[0].url`을 다운로드하세요. `failed`는 최종 상태입니다.

## 빠른 시작: Ark 호환 API {#quickstart-ark-compatible-api}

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

`duration`과 `ratio`는 필수이며, 최상위 필드로 지정하거나 `--rt 16:9 --dur 5`와 같은 prompt suffix로 지정할 수 있습니다. `GET /api/v3/contents/generations/tasks/{id}`를 폴링하세요: `queued` 및 `running`은 계속 폴링하라는 의미이며, `succeeded`가 되면 `content.video_url`을 다운로드하세요.
`failed`, `expired` 및 `cancelled`는 최종 상태입니다. 요청과 응답은
[Sand AI의 Ark 호환성 문서](https://platform.sand.ai/docs/ark-generations/)를 따릅니다.

## 빠른 시작: Sand AI 네이티브 API {#quickstart-sand-ai-native-api}

이 페이지의 요청으로 generation을 생성한 다음(위의 API reference 참조), 이를 조회하세요:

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

5개 필드는 항상 모두 존재합니다. `queued` 및 `processing`은 계속 폴링하라는 의미이며, `succeeded`가 되면 `output.videoUrl`을 다운로드하세요.
`failed` 및 `canceled`는 최종 상태이며, 실패한 generation에는 `error.code`
(`generation_failed`, `generation_timeout` 또는 `content_policy_violation`)와 `error.message`가 포함됩니다. 소유 조직의 어떤 API key로도 generation을 조회할 수 있습니다.

요청은 Sand AI의 문서에 따라 검증됩니다: `resolution`을 제외한 알 수 없는 필드(`watermark`를 포함하며, `false`인 경우도 포함), `role`, `null` 값은 `details`에 필드 경로와 함께 `400 invalid_parameter`를 반환합니다. 예를 들어
`{"parts[1].image.url": "..."}`입니다. JSON object가 아니거나 key를 반복하는 body는 `400 invalid_request`를 반환합니다. 요청과 응답은
[Sand AI의 네이티브 API 문서](https://platform.sand.ai/docs/create-generation/)를 따릅니다.

## 오류 {#errors}

| HTTP | Ark 호환 API | 네이티브 API | 의미 |
| --- | --- | --- | --- |
| 400 | `InvalidParameter` / `MissingParameter` | `invalid_parameter`, `invalid_request`, `model_not_supported`, `invalid_image_url`, `invalid_media_url` | 요청을 수정하세요 |
| 400 / 402 | `InsufficientBalance` (400) 또는 `PermissionDenied` (402) | `insufficient_credits` (400) | 크레딧을 추가하세요 |
| 403 / 400 | `PermissionDenied` (403) | `insufficient_credits` (400, create only) | API key가 지출 한도에 도달했습니다. Console에서 상향하세요 |
| 401 | `AuthenticationError` | `invalid_api_key` | API key를 확인하세요 |
| 403 | `PermissionDenied` / `AccessDenied` | `permission_denied`, `organization_banned` | 계정이 아직 이 모델을 사용할 수 없거나, key가 제한되어 있습니다 |
| 404 | `ResourceNotFound` | `generation_not_found` | 알 수 없는 id이거나, 다른 사람의 소유입니다 |
| 429 | `RateLimitExceeded` | `rate_limit_exceeded` | 속도를 늦추거나, 실행 중인 generation이 끝날 때까지 기다리세요 |
| 5xx | `InternalServiceError`, `ServiceUnavailable` | `internal_error`, `service_unavailable` | 백오프를 사용해 읽기를 재시도하세요. create를 자동으로 다시 보내지 마세요 |

MAGI-2는 유료 모델입니다: 조직은 첫 충전 후에 호출할 수 있습니다. 실패한 generation은 과금되지 않습니다.

## 요금 {#billing}

출력 비디오 1초당 $0.08이며, 네이티브 오디오가 포함됩니다. 4초는 $0.32, 5초는 $0.40, 30초는 $2.40입니다. 가격은 모든 API에서 동일합니다.
## Sand AI와의 차이점 {#differences-from-sand-ai}

- 생성 ID와 작업 ID는 UUID 문자열이며, 10진 정수가 아닙니다. 이를 불투명한 문자열로 취급하고 정수로 파싱하지 마세요.
- 비디오 URL은 SandBase에 저장되며 만료되지 않으므로 `urlExpiresAt`은 `null`입니다(Sand AI는 60분 서명 URL을 반환합니다).
- 속도 제한과 동시성은 Sand AI의 기본값이 아니라 SandBase 조직 설정을 따릅니다.
- 업로드된 Sand AI 자산(`POST /v1/assets`, `assetId`, `asset://`)은 지원되지 않습니다. 공개 HTTPS URL을 전달하세요. 이미 HTTPS URL을 사용하는 요청은 변경 없이 동작합니다.
- 참조 미디어는 유형별로 그룹화되어 모델에 전송됩니다(이미지, 그다음 비디오, 그다음 오디오). 각 유형 내의 순서는 유지되지만, 유형 간의 상대적 순서는 유지되지 않습니다.
- 대부분의 미디어 다운로드 및 모더레이션 실패는 생성 요청의 오류가 아니라, 생성이 실행될 때 `failed` 생성으로 표시됩니다.
- 네이티브 API 요청 본문은 4 MiB로 제한됩니다.
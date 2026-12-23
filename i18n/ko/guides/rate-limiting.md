---
i18nSource: db83eea22d1dbfa8
title: 속도 제한
description: 횟수가 제한된 재시도, 지터, 대기열, 멱등성을 고려한 요청 처리로 SandBase API 속도 제한을 안전하게 처리합니다.
---

# 속도 제한 {#rate-limits}

조직에는 [계정 수준](/guides/concurrency-limits#default-limits)에 따라 분당 속도 제한가 설정되어 있습니다.
이 한도는 조직의 모든 API 키가 공유하며, 1분 슬라이딩 윈도우 기준으로 집계됩니다. 업스트림 모델 제공업체도 자체 `429 Too Many Requests` 응답을 반환할 수도 있습니다.

## 계정 수준별 기본 한도 {#default-limits-by-account-level}

수준은 [동시성 제한](/guides/concurrency-limits#default-limits)에 설명된 대로 단일 유료 충전의 최대 금액으로 정해집니다.

| 수준 | 단일 충전 | LLM 요청 / 분 | 이미지 요청 / 분 | 무료 모델 / 분 |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | 기본 | 120 | 20 | 30 |
| Silver | $10 이상 | 600 | 60 | 60 |
| Gold | $100 이상 | 2,000 | 300 | 200 |
| Platinum | $500 이상 | 5,000 | 1,000 | 500 |
| Diamond | 영업팀에 문의 | 사용자 지정 | 사용자 지정 | 사용자 지정 |

- **LLM 요청**에는 `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, 그리고 Gemini의 `generateContent` 및 `streamGenerateContent` 엔드포인트가 집계되며, Gemini `generateContent`를 통해 호출된 이미지 모델도 포함됩니다.
- **이미지 요청**은 `POST /v1/run`, `POST /v1/chat/completions`, 그리고 OpenAI Images 엔드포인트(`/v1/images/generations`, `/v1/images/edits`)를 통해 제출된 이미지 모델이 집계됩니다. Chat Completions를 통해 호출된 이미지 모델은 LLM 한도와 이미지 한도 모두에 집계됩니다. Gemini `generateContent`를 통해 호출된 이미지 모델은 LLM 한도에만 집계됩니다.
- **무료 모델**은 ID가 `:free`로 끝나는 모델입니다. (예: `deepseek/deepseek-v4.1-flash:free`). 무료 모델은 LLM 한도와 별도로 집계되며, 두 한도가 모두 적용됩니다. 동일한 ID에서 `:free`를 뺀 유료 모델에는 무료 모델 한도가 적용되지 않습니다.
- **Diamond** 한도는 SandBase 영업팀과 협의하여 워크로드에 맞게 설정됩니다. Platinum 한도보다 더 높은 한도가 필요하면 [영업팀에 문의](https://www.sandbase.ai/contact-sales)하세요.
- SandBase가 조직에 설정한 한도는 기본값보다 높든 낮든 기본 LLM 한도를 대체합니다. 또한 기본 LLM 한도가 없는 `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, 그리고 Volcengine 및 Tripo 호환 작업 엔드포인트에도 적용됩니다. 조직의 모든 API 키가 동일한 한도에 집계되므로, 키를 더 많이 만든다고 한도가 늘어나지는 않습니다.
- 워크로드에 더 높은 한도가 필요하면 조직, 애플리케이션, 예상 평상시 요청 속도, 예상 버스트 요청 속도를 알려 주시고 [Discord](https://discord.com/invite/4hXv2f5Q9f)에서 SandBase 지원팀에 문의하세요.
- `GET /v1/run/{id}`와 같은 폴링 엔드포인트는 집계되지 않습니다.

## 429 응답 처리 {#handle-a-429-response}

플랫폼에서 생성된 `/v1/*` 속도 제한 응답은 평면(flat) 오류 본문을 사용합니다.

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

이미지 및 무료 모델 한도는 `Image rate limit reached` 또는 `Free model rate limit reached`로 시작하는 메시지를 반환하며, 이 메시지에는 해당 한도, 한도를 높이는 충전 금액, 그리고 (무료 모델의 경우) 전환할 유료 모델이 명시됩니다. 프로토콜 호환 엔드포인트는 Anthropic 또는 Google 오류 형식처럼 자체 오류 형식으로 동일한 `429`를 반환합니다. 제공업체에서 발생한 응답은 호환 엔드포인트의 오류 형식을 사용할 수 있으며, 제공업체의 속도 제한 헤더를 포함할 수 있습니다.

`Retry-After` 및 남은 할당량 헤더는 보장되지 않습니다. `Retry-After`가 있으면 이를 따르세요. 그렇지 않으면 지터가 있는 지수 백오프와 최대 시도 횟수를 사용하세요.

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

OpenAI SDK는 `max_retries`를 통한 내장 재시도도 지원합니다. SDK 재시도와 애플리케이션 재시도 루프 중 하나를 의도적으로 선택해 여러 계층에서 재시도가 겹쳐 늘어나지 않도록 하세요.

## 안전한 작업만 재시도 {#retry-only-safe-operations}

추론 요청을 반복하면 생성이 한 번 더 일어나 추가 비용이 발생할 수 있습니다. 애플리케이션이 재생성을 허용하는 경우에만 재시도하세요. 상태를 변경하는 요청은 해당 작업의 멱등성이 문서화되어 있거나 첫 번째 시도가 성공하지 않았음을 애플리케이션이 증명할 수 있는 경우가 아니라면 자동으로 재시도하지 마세요.

스트리밍 요청의 경우, `429`는 보통 스트림이 시작되기 전에 도착합니다. 바이트가 도착한 이후에는 연결 끊김을 속도 제한 오류로 가정하지 말고 중단된 생성으로 처리하세요. 부분 출력을 유지할지 폐기할지는 제품 요구 사항에 따라 결정하세요. 다시 시작하면 새 생성이 만들어집니다.

## 처리량 제어 {#control-throughput}

- 제한 없는 배치를 한꺼번에 보내지 말고 동시성에 상한을 두세요.
- 갑작스럽게 몰리는 작업은 대기열에 넣고 전송 속도를 완화하세요.
- 중복 요청을 피하고, 개인정보 및 최신성 요구 사항이 허용하는 경우 재사용 가능한 결과를 캐시하세요.
- 소유권, 지출 관리, 폐기를 위해 별도의 키를 사용하세요. 플랫폼 한도를 우회하기 위한 용도가 아닙니다.
- 문제 해결을 위해 엔드포인트, 모델, HTTP 상태, 정제된 오류 본문을 기록하세요.
- 워크로드에 계정 수준이 제공하는 것보다 더 높은 한도가 필요하면 [Discord](https://discord.com/invite/4hXv2f5Q9f)에서 SandBase 지원팀에 문의하세요.

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

동시성은 분당 요청 수와 동일하지 않습니다. 관찰된 지연 시간과 계정 수준의 한도에 맞춰 둘 다 조정하세요.

::: info 일일 무료 API 호출
조직의 UTC 하루 기준 100회의 무료 데이터 API 호출은 속도 제한이 아니라 청구 허용량입니다. 이를 초과한 호출은 거부되지 않고 호출당 요금이 청구됩니다. [일일 무료 API 호출](/guides/billing#daily-free-api-calls)을 참조하세요.
:::

::: tip 동시성
작업 제출은 계정 수준에 따라 조직이 동시에 실행할 수 있는 작업 수로도 제한됩니다. Bronze와 Silver에서는 `POST /v1/run` 및 `/v1/api/*`의 모든 모델 유형이, 그리고 모든 수준에서 모든 엔드포인트의 동영상 작업이 대상입니다.
이때의 `429`에는 `organization concurrency limit exceeded`라는 메시지가 표시되며, 시간이 지나서가 아니라 실행 중인 작업이 완료되면 해제됩니다. [동시성 제한](/guides/concurrency-limits)을 참조하세요.
:::

## 관련 안내 {#related-guidance}

- [오류 처리](/guides/error-handling)
- [스트리밍](/guides/streaming)
- [API 오류 참조](/api-reference/errors)
- [API 키](/getting-started/api-keys)
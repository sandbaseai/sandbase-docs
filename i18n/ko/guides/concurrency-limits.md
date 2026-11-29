---
i18nSource: 7ac5e20719822439
title: 동시성 제한
description: 조직에서 한 번에 실행할 수 있는 작업 수, 계정 수준에 따라 제한이 어떻게 확장되는지, 그리고 비디오 제출 시 429와 402를 처리하는 방법입니다.
---

# 동시성 제한 {#concurrency-limits}

동시성 제한은 조직이 동시에 진행 중일 수 있는 작업 수를 제어합니다. 모든 조직에는 계정 수준이 있으며, 해당 수준이 동시성 제한을 결정합니다. 제한에 도달하면 아래에서 확인되는 엔드포인트로의 새 제출은 실행 중인 작업 중 하나가 완료될 때까지 `429`으로 거부됩니다. 이 작업들은 대기열에 들어가지 않습니다.

이 제한은 모든 API 키에 걸쳐 조직 전체에 적용됩니다. 어떤 제출이 확인되는지는 엔드포인트에 따라 다릅니다:

- `POST /v1/run` 및 `/v1/api/{vendor}/...`를 통한 Platform API 호출은 Bronze 및 Silver에서 이미지, 오디오, LLM, 데이터 API 작업을 포함한 모든 모델 유형에 대해 확인됩니다. Gold 및 Platinum에서는 비디오 작업만 계산됩니다.
- Chat Completions, Responses, Messages, OpenAI Images, 그리고 프로토콜 호환 Gemini 및 Volcengine 엔드포인트와 같은 다른 엔드포인트는 비디오 제출만 확인합니다.

## 동작 방식 {#how-it-works}

확인되는 작업을 제출하면, SandBase는 조직이 현재 진행 중인 작업 수를 계산합니다. 즉, `pending` 또는 `running` 상태의 작업을 의미합니다. 그 수가 이미 제한에 도달했다면 제출은 즉시 `429`으로 거부됩니다. 작업은 생성되지 않으며 요금도 청구되지 않습니다.

Bronze 및 Silver에서는 이 수가 비디오뿐 아니라 조직 내 모든 진행 중인 요청을 포함합니다. 스트리밍 Chat Completions가 아직 열려 있는 상태에서 확인되는 작업을 제출하면 하나의 슬롯을 사용합니다. 동일한 조직이 긴 스트리밍 채팅과 비디오 작업을 함께 실행한다면, 용량 계획 시 이를 모두 고려해야 합니다. Gold 및 Platinum에서는 진행 중인 비디오 작업만 계산됩니다.

작업이 최종 상태(`completed`, `failed`, 또는 `timeout`)에 도달하면 즉시 슬롯이 해제됩니다. 별도로 해제할 작업은 없습니다. 슬롯은 시간이 아니라 작업 종료 시점에 해제되므로, 이 `429`는 분당 [rate limit](/guides/rate-limiting)과 다릅니다. 정해진 간격을 기다리는 것만으로는 슬롯이 생긴다고 보장할 수 없습니다. 대신 자신의 작업 중 하나가 끝날 때까지 기다리세요.

## 기본 제한 {#default-limits}

모든 새 조직은 **Bronze**로 시작하며, 동시 작업 제한은 2개입니다. 수준은 단일 성공적인 충전 금액에 따라 자동으로 증가합니다.

| 수준 | 단일 충전 | 동시성 |
|-------|---------------|-------------|
| Bronze | 기본값 | 2 tasks |
| Silver | $10 이상 | 10 tasks |
| Gold | $100 이상 | 20 videos |
| Platinum | $500 이상 | 100 videos |
| Diamond | 영업팀에 문의 | 사용자 지정 |

- **누적 합계가 아니라 단일 충전 기준입니다.** $60 충전 2번은 Silver를 유지합니다. $100 충전 1번은 Gold로 올라갑니다.
- **업그레이드만 가능합니다.** 이후에 더 작은 금액을 충전해도 수준이 낮아지지 않습니다.
- **유료 충전만 해당됩니다.** 프로모션 크레딧, 가입 크레딧, 쿠폰은 수준에 영향을 주지 않습니다.
- **즉시 적용됩니다.** 결제가 성공하면 새 제한이 다음 요청부터 적용됩니다.
- **Gold 및 Platinum은 비디오만 계산합니다.** 다른 진행 중인 작업은 슬롯을 사용하지 않습니다. LLM 및 이미지 요청의 분당 제한은 [Rate limits](/guides/rate-limiting#default-limits-by-account-level)에 나와 있습니다.

## 제한 늘리기 {#increasing-your-limit}

제한을 가장 직접적으로 올리는 방법은 위 표의 다음 기준점에 도달하는 단일 충전을 하는 것입니다.

동시 비디오가 100개를 초과하거나 월간 크레딧 한도가 필요한 경우, **Diamond** 수준에 대해 [contact sales](https://www.sandbase.ai/contact-sales)로 연락하거나 [contact@sandbase.ai](mailto:contact@sandbase.ai)로 이메일을 보내세요. Diamond 한도는 작업량에 맞춰 SandBase 영업팀과 협의하여 정해집니다. 이 수준은 SandBase 팀이 설정하며 충전으로는 변경되지 않습니다.

## 비디오 제출 시 크레딧 확인 {#credit-check-on-video-submissions}

동시성 확인과 함께, SandBase는 각 비디오 작업을 수락하기 전에 비용을 추정합니다. 추정 금액이 사용 가능한 크레딧(잔액과 크레딧 한도 포함)을 초과하면 제출은 `402`로 거부됩니다. 작업은 생성되지 않으며 요금도 청구되지 않습니다.

- 각 제출은 현재 잔액과 비교해 확인됩니다. 아직 실행 중인 작업은 아직 청구되지 않았으므로, 여러 비디오를 한 번에 제출할 때는 여유분을 남겨두세요.
- 모델의 가격이 실행 후에만 알 수 있는 출력에 따라 달라지는 경우, 사전에 비용을 추정할 수 없습니다. 제출은 수락되며 작업이 끝날 때 정상적으로 청구됩니다.

## 동시성 오류 처리 {#handling-concurrency-errors}

### 429: 동시성 제한 도달 {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

`Retry-After` 헤더는 전송되지 않습니다. 제한은 미리 알려져 있으므로, 가장 신뢰할 수 있는 방법은 이를 초과하지 않는 것입니다. 클라이언트 측에서 동시에 진행 중인 비디오 작업 수를 제한하고, 이전 작업이 끝난 뒤에만 다음 작업을 제출하세요:

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

같은 조직의 다른 서비스도 제출을 하고 있어서 여전히 `429`가 발생한다면, 지수 백오프와 지터를 사용해 재시도하세요. 무한 루프로 빠르게 반복 재시도하지 말고, 제한된 횟수 후에는 포기하세요.

### 402: 이 비디오에 대한 크레딧이 부족함 {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

재시도하지 마세요. 충전하거나, 더 짧은 길이 또는 더 낮은 해상도를 선택해 비용을 줄이세요.

### 호환 API {#compatible-apis}

프로토콜 호환 엔드포인트는 자체 네이티브 형식으로 이러한 오류를 반환합니다. 예를 들어, Volcengine 호환 `/api/v3/contents/generations/tasks` 엔드포인트는 `429`에 대해 `RateLimitExceeded`를, `402`에 대해 `AccountOverdueError`를 반환합니다.

## 관련 항목 {#related}

- [Rate limits](/guides/rate-limiting): 분당 요청 제한
- [Pricing](/guides/billing): 크레딧 및 충전
- [Errors](/api-reference/errors): 모든 오류 코드
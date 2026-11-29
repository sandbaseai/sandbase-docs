---
i18nSource: 9b70935eb68b9dc1
title: 요금 및 사용량
description: 현재 모델 요금을 확인하고, 작업 비용을 검토하며, SandBase 청구를 안전하게 관리하세요.
---

# 가격 및 사용량 {#pricing-and-usage}

SandBase는 사용량 기반 결제를 사용합니다. 모델 사용 가능 여부, 가격 공식, 캐시 배수, 그리고 기능별
요금은 독립적으로 변경될 수 있으므로, 통합은 복사해 둔 가격
표에 의존하지 말고 실시간 메타데이터를 읽어야 합니다.

## 일일 무료 API 호출 {#daily-free-api-calls}

모든 조직은 UTC 기준 하루마다 100회의 무료 데이터 API 호출(search, social, scraping, e-commerce, finance)을 받습니다. 이
할당량은 모든 적격 데이터 API와 조직의 모든 키에서 공유되며, 00:00 UTC에 초기화됩니다. LLMs와
미디어 모델은 대상이 아닙니다. 일부 데이터 API도 대상이 아닙니다: 더 비싸거나 공식 기반 요금이 적용되는 것들, 예를 들어 일부
batch endpoints, crawl endpoints, Xiaohongshu PGY, 그리고 Douyin Xingtu `kol-*` routes는 첫 호출부터
과금됩니다. 도구를 확인하려면 `sandbase_inspect`를 실행하세요: 적격 도구에는 `pricing.free_quota`가 포함되며, 그것이 없는 도구는 항상
과금됩니다.

- 할당량 내의 호출은 요금이 부과되지 않으며, 잔액이 0인 조직도 이를 사용할 수 있습니다.
- 100번째 호출 이후에는 적격 호출이 계속 동작하며, 도구에 표시된 가격으로 호출당 과금됩니다. 할당량이
  소진되었다고 해서 거부되거나 속도 제한되지 않습니다.
- 사용하지 않은 호출은 다음 날로 이월되지 않습니다.

[SandBase MCP tools](/setup/)에서 `sandbase_inspect`는 적격 도구를 `pricing.free_quota`
(`daily_limit`, `scope`, `resets`)로 표시합니다. `sandbase_account`는 오늘의 할당량을 `free_api_quota`로 반환하며
`daily_limit`, `used_today`, `remaining`, `resets_at`를 포함합니다. `used_today`와 `remaining`은 집계가
일시적으로 불가능할 때는 생략됩니다. 실행이 정산된 후에는 `sandbase_run`과 `sandbase_run_get`이 `free_quota_status`를 보고합니다:
`free`(할당량으로 커버됨), `overage`(할당량 소진 후 과금됨), 또는 `degraded`(할당량 집계가 불가능하여
과금되지 않음).

## Console에서 결제 관리 {#manage-billing-in-the-console}

**Developer → Billing**을 사용하여 잔액을 확인하고, 크레딧을 구매하고, 자동 충전을 설정하고, 쿠폰을 사용하고, 조직에
사용 가능한 결제 설정을 관리하세요. 조직 수준의 요청, 토큰, 비용 요약은 **Developer → Activities → Usage**에서
확인할 수 있습니다.

::: info 공개 API 경계
잔액, 충전, 결제 내보내기, 그리고 조직 전체 사용량 엔드포인트는 현재 지원되는 공개
API에 포함되지 않습니다. Console 네트워크 요청을 자동화하거나 내부 Console 경로에 의존하지 마세요.
:::

## 현재 모델 가격 확인 {#read-current-model-pricing}

먼저 활성화된 모델을 찾으세요:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

그다음 해당 모델의 전체 모델 카드를 요청하세요:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

목록 엔드포인트는 탐색에 최적화되어 있으며, 자세한 토큰, 캐시, 추론 가격은 의도적으로 생략합니다.
상세 응답의 `model_card`에서 선택한 모델의 자세한 가격을 읽으세요. 모든 LLM, 미디어 모델, 임베딩 모델, 또는 API 기능에
적용되는 보편적 공식은 없습니다.

## 하나의 작업에 기록된 비용 확인 {#check-one-task-s-recorded-cost}

작업이 task ID를 반환하면, 해당 정산 기록을 조회하세요:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

응답은 현재 `cost`와 `estimated_cost`를 구분하며 정산이 최종인지 여부를 보고합니다. `settled`가 `true`가
되기 전에는 비용 정산에 `cost`를 사용하지 마세요. 작업 기록은 회계 장부가 아니라 운영 조회 데이터입니다. 정산 및
장기 기록에는 **Developer → Activities → Usage** 아래에서 제공되는 결제 기록과 CSV 내보내기를 사용하세요.

## 비용 제어 실천 방법 {#cost-control-practices}

- 새 워크로드를 시작하기 전에 현재 모델 카드를 확인하세요.
- `capability_tags`, `supported_modes`, `unified_schema`를 확인하세요. 더 저렴한 대안은 필요한 입력과 출력 동작을
  지원할 때만 유용합니다.
- 불필요한 프롬프트 컨텍스트를 제한하고, 선택한 모델이 지원할 때는 적절한 출력 토큰 한도를 설정하세요.
- 캐시는 모델별로 다르게 취급하세요. 제공자 전체에 적용되는 할인이라고 가정하지 말고 모델 카드와 반환된 사용량 필드를 확인하세요.
- task-cost 조회용으로만 task ID를 기록하세요. 비동기 `/v1/run` 작업의 경우 반환된 불투명 run ID를 기록하고 `status`가 `pending` 또는 `running`인 동안에만 `GET /v1/run/{id}`를 폴링하세요.
- 조직에 대해 Console에 노출된 지출 제어를 사용하세요.

## 결제 오류 {#payment-errors}

API 작업은 조직이 요청 비용을 충당할 수 없을 때 HTTP `402`를 반환할 수 있습니다. 오류 봉투는 API 호환성 표면에 따라 달라지므로, 하나의 메시지 문자열에 일치시키지 말고 HTTP 상태와 문서화된 오류 객체를 처리하세요. Console에서 결제를 해결한 후에는 작업의 idempotency 및 복구 규칙에 따라 다시 시도하세요.

비디오 제출은 시작되기 전에 예상 비용도 검사됩니다. $10 이상을 한 번 충전하면 계정 등급이 올라가며,
더 많은 작업을 동시에 실행하고 분당 더 많은 요청을 보낼 수 있습니다. [동시성 제한](/guides/concurrency-limits) 및 [Rate limits](/guides/rate-limiting)을 참조하세요.

현재 공개 계약은 [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost), 그리고
[Errors](/api-reference/errors)를 참조하세요.
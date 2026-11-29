---
i18nSource: db83eea22d1dbfa8
title: Giới hạn tốc độ
description: Xử lý an toàn giới hạn tốc độ của SandBase API với số lần thử lại có giới hạn, jitter, hàng đợi và xử lý yêu cầu có xét đến tính idempotent.
---

# Giới hạn tốc độ {#rate-limits}

Tổ chức của bạn có giới hạn số yêu cầu mỗi phút được đặt theo [cấp tài khoản](/guides/concurrency-limits#default-limits).
Chúng được chia sẻ bởi mọi API key trong tổ chức và được tính trên một cửa sổ trượt một phút. Các nhà cung cấp mô hình upstream
cũng có thể trả về phản hồi `429 Too Many Requests` riêng của họ.

## Giới hạn mặc định theo cấp tài khoản {#default-limits-by-account-level}

Cấp của bạn được xác định bởi khoản nạp tiền trả phí đơn lẻ lớn nhất, như mô tả trong [Concurrency limits](/guides/concurrency-limits#default-limits).

| Cấp | Nạp tiền đơn lẻ | Yêu cầu LLM / phút | Yêu cầu hình ảnh / phút | Mô hình miễn phí / phút |
|-------|---------------|--------------------|----------------------|-------------------|
| Bronze | Mặc định | 120 | 20 | 30 |
| Silver | $10 trở lên | 600 | 60 | 60 |
| Gold | $100 trở lên | 2,000 | 300 | 200 |
| Platinum | $500 trở lên | 5,000 | 1,000 | 500 |
| Diamond | Liên hệ bộ phận bán hàng | Tùy chỉnh | Tùy chỉnh | Tùy chỉnh |

- **Yêu cầu LLM** tính `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, và các endpoint Gemini `generateContent` và `streamGenerateContent`, bao gồm cả các mô hình hình ảnh được gọi thông qua Gemini `generateContent`.
- **Yêu cầu hình ảnh** tính các mô hình hình ảnh được gửi qua `POST /v1/run`, `POST /v1/chat/completions`, và các endpoint OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Một mô hình hình ảnh được gọi qua Chat Completions sẽ được tính vào cả giới hạn LLM và giới hạn hình ảnh. Các mô hình hình ảnh được gọi qua Gemini `generateContent` chỉ được tính vào giới hạn LLM.
- **Mô hình miễn phí** là các mô hình có ID kết thúc bằng `:free`, chẳng hạn `deepseek/deepseek-v4.1-flash:free`. Chúng được tính riêng với giới hạn LLM, và cả hai đều áp dụng. Mô hình trả phí có cùng ID nhưng bỏ `:free` thì không có giới hạn mô hình miễn phí.
- Giới hạn **Diamond** được thiết lập cho khối lượng công việc của bạn với bộ phận bán hàng của SandBase. [Liên hệ bộ phận bán hàng](https://www.sandbase.ai/contact-sales) nếu cần nhiều hơn giới hạn Platinum.
- Giới hạn mà SandBase đặt cho tổ chức của bạn sẽ thay thế giới hạn LLM mặc định, cao hơn hoặc thấp hơn. Nó cũng áp dụng cho `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, và các endpoint tác vụ tương thích của Volcengine và Tripo, vốn không có giới hạn LLM mặc định. Mọi API key trong tổ chức đều được tính vào cùng các giới hạn đó, vì vậy tạo thêm key sẽ không làm tăng chúng.
- Nếu khối lượng công việc của bạn cần giới hạn cao hơn, hãy liên hệ bộ phận hỗ trợ SandBase với thông tin tổ chức, ứng dụng, tốc độ ổn định dự kiến, và tốc độ bùng nổ dự kiến.
- Các endpoint thăm dò như `GET /v1/run/{id}` không được tính.

## Xử lý phản hồi 429 {#handle-a-429-response}

Các phản hồi giới hạn tốc độ do nền tảng tạo ra cho `/v1/*` sử dụng một thân lỗi phẳng:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Giới hạn hình ảnh và mô hình miễn phí trả về một thông điệp bắt đầu bằng `Image rate limit reached` hoặc
`Free model rate limit reached` và nêu tên giới hạn, khoản nạp tiền giúp tăng giới hạn đó, và (đối với mô hình miễn phí) mô hình trả phí
để chuyển sang. Các endpoint tương thích giao thức trả về cùng `429` trong bao lỗi riêng của chúng,
chẳng hạn như dạng lỗi của Anthropic hoặc Google. Phản hồi từ nhà cung cấp có thể sử dụng dạng lỗi của endpoint tương thích
và có thể bao gồm các header giới hạn tốc độ của nhà cung cấp.

Các header `Retry-After` và header quota còn lại không được đảm bảo. Nếu có `Retry-After`, hãy tuân theo. Nếu không, hãy dùng
exponential backoff với jitter và số lần thử tối đa.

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

OpenAI SDK cũng hỗ trợ cơ chế thử lại tích hợp thông qua `max_retries`. Hãy chủ ý chọn hoặc retry của SDK hoặc vòng lặp retry
ở ứng dụng để các lần retry không nhân lên qua nhiều lớp.

## Chỉ retry các thao tác an toàn {#retry-only-safe-operations}

Một yêu cầu suy luận lặp lại có thể tạo ra một lần sinh thứ hai và phát sinh thêm chi phí. Chỉ retry khi ứng dụng của bạn chấp nhận việc sinh lại. Không tự động retry một yêu cầu làm thay đổi trạng thái trừ khi thao tác đó ghi rõ tính idempotency hoặc ứng dụng của bạn có thể chứng minh lần thử đầu tiên không thành công.

Đối với các yêu cầu streaming, `429` thường xuất hiện trước khi stream bắt đầu. Một khi byte đã được nhận, hãy coi việc ngắt kết nối là một lần sinh bị gián đoạn thay vì cho rằng đó là lỗi giới hạn tốc độ. Giữ lại hoặc loại bỏ đầu ra một phần theo yêu cầu sản phẩm của bạn; bắt đầu lại sẽ tạo ra một lần sinh mới.

## Kiểm soát thông lượng {#control-throughput}

- Giới hạn concurrency thay vì giải phóng một batch không giới hạn cùng lúc.
- Xếp hàng các công việc có đột biến và làm mượt tốc độ gửi.
- Tránh các yêu cầu trùng lặp và lưu cache các kết quả có thể tái sử dụng khi yêu cầu về quyền riêng tư và độ mới cho phép.
- Dùng các key riêng cho quyền sở hữu, kiểm soát chi tiêu, và thu hồi — không phải để vượt qua giới hạn nền tảng.
- Ghi lại endpoint, model, HTTP status, và thân lỗi đã được làm sạch để khắc phục sự cố.
- Liên hệ bộ phận hỗ trợ SandBase khi một khối lượng công việc cần giới hạn cao hơn mức cấp tài khoản của nó cho phép.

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

Concurrency không giống với số yêu cầu mỗi phút. Hãy tinh chỉnh cả hai dựa trên độ trễ quan sát được và giới hạn của cấp tài khoản của bạn.

::: info Các cuộc gọi API miễn phí hằng ngày
100 cuộc gọi API dữ liệu miễn phí của tổ chức mỗi ngày UTC là một khoản trợ cấp thanh toán, không phải là giới hạn tốc độ. Các cuộc gọi vượt quá mức đó sẽ được tính phí theo từng cuộc gọi thay vì bị từ chối. Xem [Daily free API calls](/guides/billing#daily-free-api-calls).
:::

::: tip Concurrency
Việc gửi tác vụ cũng bị giới hạn bởi số lượng tác vụ mà tổ chức của bạn có thể chạy cùng lúc, dựa trên cấp tài khoản của nó:
mọi loại model trên `POST /v1/run` và `/v1/api/*` ở Bronze và Silver, và các tác vụ video trên mọi endpoint.
`429` đó cho biết `organization concurrency limit exceeded` và sẽ được xóa khi một tác vụ đang chạy hoàn tất, không phải theo bộ đếm thời gian. Xem
[Concurrency limits](/guides/concurrency-limits).
:::

## Hướng dẫn liên quan {#related-guidance}

- [Xử lý lỗi](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Tham chiếu lỗi API](/api-reference/errors)
- [API keys](/getting-started/api-keys)
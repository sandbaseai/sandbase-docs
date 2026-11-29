---
i18nSource: 7ac5e20719822439
title: Giới hạn đồng thời
description: Số lượng tác vụ mà tổ chức của bạn có thể chạy cùng lúc, cách giới hạn tăng theo cấp tài khoản của bạn, và cách xử lý 429 và 402 khi gửi video.
---

# Giới hạn đồng thời {#concurrency-limits}

Giới hạn đồng thời kiểm soát số lượng tác vụ mà tổ chức của bạn có thể đang xử lý cùng lúc. Mỗi tổ chức có một cấp tài khoản, và cấp đó đặt ra giới hạn đồng thời của nó. Khi bạn chạm tới giới hạn, các lượt gửi mới trên những endpoint được kiểm tra bên dưới sẽ bị từ chối với `429` cho đến khi một trong các tác vụ đang chạy của bạn hoàn tất. Chúng không được xếp hàng đợi.

Giới hạn áp dụng cho toàn bộ tổ chức, trên tất cả API keys. Những lượt gửi nào được kiểm tra phụ thuộc vào endpoint:

- `POST /v1/run` và các lời gọi Platform API qua `/v1/api/{vendor}/...` được kiểm tra cho mọi loại model, bao gồm các thao tác image, audio, LLM, và data API, ở Bronze và Silver. Ở Gold và Platinum chỉ các tác vụ video mới được tính.
- Các endpoint khác, như Chat Completions, Responses, Messages, OpenAI Images, và các endpoint tương thích giao thức Gemini và Volcengine, chỉ kiểm tra các lượt gửi video.

## Cách hoạt động {#how-it-works}

Khi bạn gửi một tác vụ được kiểm tra, SandBase đếm số tác vụ mà tổ chức của bạn hiện đang xử lý, tức là các tác vụ ở trạng thái `pending` hoặc `running`. Nếu số đó đã bằng giới hạn của bạn, lượt gửi sẽ bị từ chối ngay lập tức với `429`. Không có tác vụ nào được tạo và không có khoản phí nào được tính.

Ở Bronze và Silver, số đếm bao gồm mọi request đang xử lý trong tổ chức của bạn, không chỉ video. Một chat completion streaming vẫn còn mở khi bạn gửi một tác vụ được kiểm tra sẽ chiếm một slot. Nếu cùng một tổ chức chạy các chat streaming dài và các job video, hãy tính tất cả chúng khi lập kế hoạch năng lực. Ở Gold và Platinum chỉ các tác vụ video đang xử lý mới được tính.

Một slot được giải phóng ngay khi một tác vụ đạt trạng thái cuối cùng (`completed`, `failed`, hoặc `timeout`). Bạn không cần thực hiện thao tác giải phóng nào ở phía mình. Vì các slot được giải phóng khi tác vụ hoàn tất, chứ không theo bộ đếm thời gian, `429` này khác với [rate limit](/guides/rate-limiting) theo phút. Chờ một khoảng thời gian cố định không đảm bảo có slot trống. Thay vào đó, hãy chờ một trong các tác vụ của chính bạn hoàn tất.

## Giới hạn mặc định {#default-limits}

Mỗi tổ chức mới bắt đầu ở mức **Bronze**, với giới hạn 2 tác vụ đồng thời. Cấp của bạn tăng tự động dựa trên số tiền của một lần nạp thành công duy nhất.

| Cấp | Một lần nạp | Đồng thời |
|-------|---------------|-------------|
| Bronze | Mặc định | 2 tác vụ |
| Silver | $10 trở lên | 10 tác vụ |
| Gold | $100 trở lên | 20 video |
| Platinum | $500 trở lên | 100 video |
| Diamond | Liên hệ sales | Tùy chỉnh |

- **Một lần nạp duy nhất, không phải tổng cộng dồn.** Hai lần nạp $60 vẫn giữ bạn ở Silver. Một lần nạp $100 sẽ đưa bạn lên Gold.
- **Chỉ nâng cấp.** Một lần nạp sau đó nhỏ hơn sẽ không bao giờ hạ cấp của bạn.
- **Chỉ tính các lần nạp đã trả tiền.** Tín dụng khuyến mãi, tín dụng đăng ký, và coupon không làm thay đổi cấp của bạn.
- **Có hiệu lực ngay lập tức.** Các giới hạn mới sẽ áp dụng cho request tiếp theo của bạn ngay khi thanh toán thành công.
- **Gold và Platinum chỉ tính video.** Các tác vụ đang chạy khác không dùng slot của chúng. Các giới hạn theo phút cho LLM và request image được liệt kê trong [Rate limits](/guides/rate-limiting#default-limits-by-account-level).

## Tăng giới hạn của bạn {#increasing-your-limit}

Cách trực tiếp nhất để tăng giới hạn là thực hiện một lần nạp duy nhất đạt tới ngưỡng tiếp theo trong bảng ở trên.

Để có hơn 100 video đồng thời, hoặc để có hạn mức tín dụng hàng tháng, hãy [contact sales](https://www.sandbase.ai/contact-sales) hoặc gửi email tới [contact@sandbase.ai](mailto:contact@sandbase.ai) về cấp **Diamond**. Giới hạn Diamond được thỏa thuận với bộ phận sales của SandBase cho khối lượng công việc của bạn. Cấp này được đội ngũ SandBase thiết lập và không bao giờ thay đổi bởi các lần nạp.

## Kiểm tra tín dụng trên các lượt gửi video {#credit-check-on-video-submissions}

Cùng với kiểm tra đồng thời, SandBase ước tính chi phí của mỗi tác vụ video trước khi chấp nhận nó. Nếu ước tính lớn hơn tín dụng khả dụng của bạn (số dư cộng với bất kỳ hạn mức tín dụng nào), lượt gửi sẽ bị từ chối với `402`. Không có tác vụ nào được tạo và không có khoản phí nào được tính.

- Mỗi lượt gửi được kiểm tra dựa trên số dư hiện tại của bạn. Các tác vụ vẫn đang chạy chưa bị tính phí, vì vậy hãy chừa dư địa khi bạn gửi nhiều video cùng lúc.
- Nếu giá của một model phụ thuộc vào đầu ra chỉ tồn tại sau khi nó chạy, chi phí không thể được ước tính trước. Lượt gửi sẽ được chấp nhận và được tính phí bình thường khi tác vụ hoàn tất.

## Xử lý lỗi đồng thời {#handling-concurrency-errors}

### 429: đã đạt giới hạn đồng thời {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Không có header `Retry-After` nào được gửi. Giới hạn đã được biết trước, nên cách đáng tin cậy nhất là không bao giờ vượt quá nó. Hãy giới hạn số lượng tác vụ video đang in flight ở phía client, và chỉ gửi tác vụ tiếp theo sau khi một tác vụ trước đó hoàn tất:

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

Nếu bạn vẫn nhận `429`, ví dụ vì một dịch vụ khác trong cùng tổ chức cũng đang gửi, hãy back off và thử lại. Sử dụng exponential backoff với jitter, và dừng sau một số lần thử có giới hạn thay vì retry trong một vòng lặp dày đặc.

### 402: không đủ tín dụng cho video này {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Đừng retry. Hãy nạp thêm, hoặc chọn thời lượng ngắn hơn hay độ phân giải thấp hơn để giảm chi phí.

### APIs tương thích {#compatible-apis}

Các endpoint tương thích giao thức sẽ trả về những lỗi này theo định dạng gốc của chúng. Ví dụ, endpoint tương thích Volcengine `/api/v3/contents/generations/tasks` trả về `RateLimitExceeded` cho `429` và `AccountOverdueError` cho `402`.

## Liên quan {#related}

- [Rate limits](/guides/rate-limiting): giới hạn request theo phút
- [Pricing](/guides/billing): tín dụng và nạp tiền
- [Errors](/api-reference/errors): tất cả mã lỗi
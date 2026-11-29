---
i18nSource: 71b2b38016497f33
title: Lỗi API
description: Xử lý lỗi API của SandBase theo trạng thái HTTP, nhóm endpoint, cấu trúc phản hồi được tài liệu hóa và mức độ an toàn khi thử lại.
---

# Lỗi API {#api-errors}

SandBase sử dụng các mã trạng thái HTTP tiêu chuẩn, nhưng không cung cấp một định dạng lỗi chung duy nhất. Hãy dựa vào trạng thái HTTP trước, rồi phân tích lược đồ phản hồi được tài liệu hóa cho endpoint bạn đã gọi. Đừng yêu cầu mọi lỗi phải có `code`, `param`, `message`, hoặc `request_id`.

## Dạng phản hồi {#response-shapes}

Middleware lõi và một số endpoint `/v1/*` trả về một lỗi phẳng:

```json
{"error":"organization rate limit exceeded"}
```

Các tài nguyên của nền tảng Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) trả về một đối tượng kiểu OpenAI với `code` ổn định. Xem [Lỗi nền tảng Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Webhook Events API (`/events/webhooks*`) trả về `{"code":<http status>,"message":"..."}`. Xem [Webhooks](/api-reference/webhooks#authentication-and-errors).

Các endpoint tương thích OpenAI giữ nguyên một bao bọc tương thích OpenAI. `POST /v1/messages` giữ nguyên một bao bọc tương thích Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Hãy dùng [đặc tả OpenAPI](/openapi.yaml) để biết chính xác mã trạng thái và lược đồ của một thao tác công khai.

## Xử lý mã trạng thái HTTP {#http-status-handling}

| Trạng thái | Ý nghĩa điển hình | Hành động của client |
|---|---|---|
| `400` | Dữ liệu đầu vào không hợp lệ hoặc tham số không được hỗ trợ | Sửa request bằng cách dùng endpoint và lược đồ model đã chọn. |
| `401` | Thiếu, không hợp lệ, bị thu hồi, hoặc hết hạn thông tin xác thực | Thay thế hoặc xoay vòng thông tin xác thực; không thử lại nếu không thay đổi. |
| `402` | Request không thể được tài trợ hoặc đã chạm giới hạn chi tiêu | Giải quyết số dư hoặc giới hạn của key trước khi thử lại. |
| `403` | Thông tin xác thực không có quyền, hoặc một endpoint tương thích ánh xạ lỗi chi tiêu thành 403 | Kiểm tra bao bọc riêng của endpoint và dùng một key được ủy quyền. |
| `404` | Model hoặc tài nguyên không khả dụng với bên gọi | Xác minh model ID hoặc resource ID hiện tại. |
| `409` | Xung đột trạng thái tài nguyên | Đọc trạng thái mới nhất trước khi quyết định có an toàn để thử lại hay không. |
| `422` | Dữ liệu đầu vào của tài nguyên không hợp lệ về mặt ngữ nghĩa | Sửa các giá trị trường đã được tài liệu hóa. |
| `429` | Giới hạn request mỗi phút của tổ chức hoặc giới hạn đồng thời | Thử lại với backoff có giới hạn và jitter khi thao tác an toàn để lặp lại. |
| `500`, `502`, `503`, `504` | Lỗi của SandBase hoặc upstream | Chỉ thử lại khi thao tác an toàn để lặp lại. |

Không phải endpoint nào cũng tài liệu hóa mọi trạng thái trong bảng này. Bản đồ phản hồi OpenAPI của thao tác là nguồn thẩm quyền.

## Lỗi xác thực {#authentication-errors}

Các thông báo xác thực được tài liệu hóa bao gồm:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Một scoped key được dùng ngoài phạm vi của nó sẽ trả về `403` với một body lồng nhau thay vào đó: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Các tài nguyên của nền tảng Agents trả về cùng `code` trong bao bọc riêng của chúng.

Dùng `Authorization: Bearer $SANDBASE_API_KEY` cho các endpoint tiêu chuẩn. `POST /v1/messages` cũng chấp nhận `x-api-key`; các endpoint tương thích giao thức của Google tự tài liệu hóa các header key được hỗ trợ của riêng chúng.

Một key đã bị thu hồi không thể được kích hoạt lại. Hãy tạo một key thay thế, cập nhật ứng dụng đang sử dụng, xác minh nó, rồi xóa mọi tham chiếu còn lại đến key cũ.

## Giới hạn tốc độ {#rate-limits}

`organization rate limit exceeded` (`429`) có nghĩa là tổ chức của bạn đã đạt giới hạn số request LLM mỗi phút, và tất cả API key của tổ chức đều dùng chung giới hạn này. Mặc định phụ thuộc vào cấp tài khoản của bạn; nếu SandBase đã đặt một giới hạn cho tổ chức của bạn thì giới hạn đó sẽ thay thế. Request hình ảnh và request model miễn phí (`:free`) có giới hạn mỗi phút riêng; thông báo `429` của chúng bắt đầu bằng `Image rate limit reached` hoặc `Free model rate limit reached` và nêu tên giới hạn cùng mức nạp thêm làm tăng nó. Các endpoint tương thích giao thức trả về các lỗi này trong bao bọc riêng của chúng. Xem [Giới hạn tốc độ](/guides/rate-limiting#default-limits-by-account-level) để biết các con số.

Nếu phản hồi có `Retry-After`, hãy tôn trọng nó. Nếu không, hãy dùng exponential backoff có giới hạn với jitter. Xem [Giới hạn tốc độ](/guides/rate-limiting) để biết các mẫu làm mượt request.

Việc gửi task có hai kiểm tra bổ sung. `organization concurrency limit exceeded` (`429`) có nghĩa là tổ chức của bạn đã có số task đang chạy bằng với mức mà cấp tài khoản cho phép; giới hạn này sẽ được gỡ khi một task đang chạy hoàn tất. Ở Bronze và Silver, nó áp dụng cho mọi loại model trên `POST /v1/run` và `/v1/api/*`, cũng như các lần gửi video trên các endpoint khác. Ở Gold và Platinum, chỉ các task video mới được tính. `insufficient credit for estimated video cost` (`402`) có nghĩa là chi phí ước tính lớn hơn số dư cộng hạn mức tín dụng của bạn; hãy nạp thêm trước khi thử lại. Xem [Giới hạn đồng thời](/guides/concurrency-limits).

## An toàn khi thử lại {#retry-safety}

Dùng thứ tự quyết định này:

1. Xác định liệu thao tác đã tạo ra một tác động có thể quan sát được từ bên ngoài hay chưa.
2. Không thử lại một request `400`, `401`, `402`, `403`, `404`, hoặc `422` nếu không thay đổi.
3. Với `409`, đọc trạng thái tài nguyên hiện tại trước khi thử lại.
4. Chỉ thử lại các phản hồi `429` và `5xx` tạm thời một số lần nhỏ, có giới hạn.
5. Trước khi lặp lại một request tạo mới, kích hoạt, tải lên, hoặc hành động bên ngoài, hãy xác nhận rằng thao tác là idempotent hoặc ứng dụng của bạn có thể đối soát các bản sao trùng lặp.

Một độ trễ phù hợp là:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Lỗi nền tảng Agents {#agents-platform-errors}

Agents, Sessions, Skills, kết nối MCP và Secrets trả về một envelope duy nhất. Với hầu hết các mã, `message` là một câu cố định, an toàn; `invalid_request` có thể kèm theo một giải thích ngắn, chẳng hạn như dạng đầu vào hoặc tùy chọn nào không được hỗ trợ. Rẽ nhánh theo `code`, không theo `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` là `authentication_error` cho 401, `server_error` cho 5xx, và `invalid_request_error` trong các trường hợp còn lại.

| HTTP | `code` | Ý nghĩa | Cần làm gì |
|---|---|---|---|
| 400 | `invalid_request` | Các trường bị định dạng sai hoặc không xác định, xác thực thất bại, hoặc một tùy chọn không được hỗ trợ | Sửa request; không thử lại nguyên trạng |
| 400 | `skill_not_found` | Một Skill hoặc phiên bản được tham chiếu không khả dụng | Sửa `skills` của Agent |
| 401 | `unauthorized` | Thiếu, không hợp lệ, hoặc xung đột các header API key | Kiểm tra `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Đã hết hạn mức chi tiêu của key hoặc số dư tổ chức | Nạp thêm credits hoặc tăng hạn mức |
| 403 | `insufficient_scope` | Key có phạm vi giới hạn và không thể dùng tài nguyên Agents | Dùng một key tiêu chuẩn được tạo từ Console |
| 403 | `org_disabled` | Tổ chức không được phép chạy Agents | Liên hệ support |
| 404 | `not_found` | Tài nguyên không tồn tại trong tổ chức của bạn | Kiểm tra ID |
| 409 | `conflict` | `row_version` cũ, một trạng thái không cho phép thay đổi, hoặc `Idempotency-Key` được dùng lại với body khác | Đọc lại tài nguyên, rồi quyết định |
| 409 | `session_input_pending` | Dữ liệu đầu vào trước đó vẫn đang được gửi | Chờ; không gửi lại với key mới |
| 409 | `session_input_expired` | Thời hạn tiếp nhận input đã hết | Kiểm tra lịch sử trước khi gửi lại |
| 409 | `session_environment_unavailable` | Môi trường thực thi không khả dụng | Chờ hoặc tạo một Session mới |
| 413 | `request_too_large` | Body request, hoặc cấu hình Session được cố định từ nó, vượt quá giới hạn kích thước | Gửi body nhỏ hơn; không thử lại nguyên trạng |
| 429 | `quota_exceeded` | Đã vượt quá quota của Agents | Thử lại sau |
| 502 | `executor_rejected`, `executor_contract_error` | Lớp thực thi từ chối request hoặc phản hồi bất ngờ | Kiểm tra cấu hình Agent, rồi thử lại |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Một phụ thuộc tạm thời không khả dụng | Thử lại với backoff và cùng `Idempotency-Key` |

`skill_runtime_incompatible` cũng có thể xuất hiện; nó được trả về dưới dạng 503 với thông điệp `internal error`.

## Lỗi streaming {#streaming-failures}

Sau khi một stream bắt đầu, một lỗi có thể xuất hiện trong định dạng stream của giao thức đó thay vì dưới dạng một HTTP response mới. Hãy coi stream là chưa hoàn chỉnh, giữ lại mọi output một phần mà ứng dụng của bạn cần, và chỉ thử lại khi việc tạo lại request là an toàn. Đừng giả định mọi provider đều phát ra cùng một terminal event hoặc finish reason.

## Gỡ lỗi vận hành {#operational-debugging}

Ghi lại endpoint, HTTP status, model hoặc resource ID đã chọn, timestamp, và mọi safe request identifier do server trả về. Tuyệt đối không ghi log authorization headers, API keys, giá trị credential, hoặc nội dung prompt nhạy cảm.

Dùng [Developer → Activities](https://www.sandbase.ai/console/activities) để kiểm tra lịch sử request của tổ chức. Khi báo cáo một lỗi dai dẳng, hãy bao gồm metadata request đã được làm sạch và request nhỏ nhất có thể tái hiện.

## Xem thêm {#see-also}

- [Xác thực](/api-reference/authentication)
- [Lỗi và thử lại](/guides/error-handling)
- [Giới hạn tốc độ](/guides/rate-limiting)
- [Hướng dẫn lỗi có thể đọc bởi AI](/for-agents/errors)
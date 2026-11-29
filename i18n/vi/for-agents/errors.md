---
i18nSource: 5a1c3cd4c6fe37bc
title: Hướng dẫn lỗi có thể đọc bởi AI
description: Xử lý lỗi API SandBase theo nhóm endpoint, trạng thái HTTP, mức an toàn khi thử lại và cấu trúc phản hồi đã được tài liệu hóa.
---

# Xử lý lỗi cho các client AI {#error-handling-for-ai-clients}

SandBase không cung cấp một lược đồ lỗi duy nhất. Hãy phân nhánh trước theo trạng thái HTTP, rồi phân tích dạng phản hồi
được tài liệu hóa cho từng họ endpoint. Đừng giả định rằng mọi phản hồi đều chứa `code`, `param`, `request_id`, hoặc một
chuỗi thông báo cụ thể.

## Các dạng phản hồi công khai {#public-response-shapes}

Middleware cốt lõi `/v1/*` và một số endpoint model hoặc resource trả về lỗi phẳng:

```json
{"error":"organization rate limit exceeded"}
```

Các resource của nền tảng Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) trả về một object kiểu OpenAI với `code` ổn định. Xem [Lỗi nền tảng Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Các gateway tương thích OpenAI giữ nguyên một envelope tương thích OpenAI. `POST /v1/messages` giữ nguyên envelope
tương thích Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Xử lý trạng thái HTTP {#http-status-handling}

| Trạng thái | Ý nghĩa | Hành động của client |
|---|---|---|
| `400` | Dữ liệu đầu vào không hợp lệ hoặc tham số không được hỗ trợ | Sửa request bằng cách dùng endpoint và schema model đã chọn. |
| `401` | Thiếu, không hợp lệ, bị thu hồi, hoặc credential đã hết hạn | Thay thế hoặc xoay vòng credential; không thử lại nếu không thay đổi. |
| `402` | Request không thể được tài trợ hoặc đã chạm giới hạn chi tiêu | Giải quyết thanh toán hoặc giới hạn key trước khi thử lại. |
| `403` | Credential không có quyền, hoặc một bề mặt tương thích ánh xạ lỗi chi tiêu sang 403 | Kiểm tra envelope được tài liệu hóa và dùng key được ủy quyền. |
| `404` | Không tìm thấy model hoặc resource | Xác minh tên model hiện tại hoặc ID resource. |
| `409` | Xung đột trạng thái resource | Đọc trạng thái resource mới nhất trước khi quyết định có an toàn để thử lại hay không. |
| `429` | Giới hạn request mỗi phút của tổ chức hoặc giới hạn đồng thời | Thử lại với exponential backoff có giới hạn và jitter. |
| `500`, `502`, `503`, `504` | Lỗi tạm thời từ SandBase hoặc upstream | Chỉ thử lại khi thao tác an toàn để lặp lại. |

## Thông báo xác thực và giới hạn tốc độ {#authentication-and-rate-limit-messages}

Các thông báo xác thực được tài liệu hóa bao gồm:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Một scoped key được dùng ngoài phạm vi của nó sẽ trả về `403` với một body lồng nhau thay vào đó: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Các resource của nền tảng Agents trả về cùng `code` trong envelope riêng của chúng.

Thông báo giới hạn tốc độ LLM là `organization rate limit exceeded` (giới hạn requests-per-minute của tổ chức,
được chia sẻ bởi tất cả API keys của tổ chức đó). Giới hạn cho image và model miễn phí (`:free`) trả về một thông báo nêu tên giới hạn và
khoản nạp thêm làm tăng giới hạn đó. Phản hồi `429` hiện không bao gồm các header `Retry-After` hoặc `X-RateLimit-*`. Giá trị mặc định
phụ thuộc vào cấp độ tài khoản; xem [Giới hạn tốc độ](/guides/rate-limiting#default-limits-by-account-level) và
[Giới hạn đồng thời](/guides/concurrency-limits#default-limits).

## Tra cứu model và resource {#model-and-resource-lookup}

Dùng `GET /v1/models` để khám phá các model ID đã được bật và `GET /v1/models/{id_or_name}` để kiểm tra một model trước
khi thực thi. Hãy coi một resource ID là opaque và xác minh nó bằng thao tác list hoặc get liên quan. Đừng dựng một
URL polling khác từ tiền tố của ID.

## Thuật toán thử lại {#retry-algorithm}

Dùng exponential backoff có giới hạn với jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Áp dụng các quy tắc sau:

- thử lại `429` sau một độ trễ do client tính toán;
- chỉ thử lại các phản hồi `5xx` tạm thời trong một số lần nhỏ, có giới hạn;
- không thử lại một request `400`, `401`, `402`, `403`, hoặc `404` không thay đổi;
- kiểm tra tính idempotent trước khi lặp lại bất kỳ request tạo, kích hoạt, hoặc hành động bên ngoài nào;
- giữ lại output một phần khi một stream thất bại và quyết định xem việc tiếp tục hay khởi động lại có an toàn không;
- hiển thị HTTP status cuối cùng và lỗi đã được làm sạch, đặc thù cho endpoint, cho bên gọi.

## Lỗi nền tảng Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, và Secrets trả về một envelope. Với hầu hết các mã, `message` là một câu cố định, an toàn; `invalid_request` có thể kèm theo một giải thích ngắn, chẳng hạn input shape hoặc option nào không được hỗ trợ. Hãy phân nhánh theo `code`, không theo `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` là `authentication_error` cho 401, `server_error` cho 5xx, và `invalid_request_error` trong các trường hợp khác.

| HTTP | `code` | Ý nghĩa | Cần làm gì |
|---|---|---|---|
| 400 | `invalid_request` | Các field bị định dạng sai hoặc không xác định, xác thực thất bại, hoặc một option không được hỗ trợ | Sửa request; không thử lại nếu không thay đổi |
| 400 | `skill_not_found` | Một Skill hoặc phiên bản được tham chiếu không khả dụng | Sửa `skills` của Agent |
| 401 | `unauthorized` | Thiếu, không hợp lệ, hoặc xung đột các header API key | Kiểm tra `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Đã hết giới hạn chi tiêu của key hoặc số dư tổ chức | Nạp thêm credits hoặc tăng giới hạn |
| 403 | `insufficient_scope` | Key có phạm vi giới hạn và không thể dùng tài nguyên Agents | Dùng một key chuẩn được tạo từ Console |
| 403 | `org_disabled` | Tổ chức không được phép chạy Agents | Liên hệ support |
| 404 | `not_found` | Resource không tồn tại trong tổ chức của bạn | Kiểm tra ID |
| 409 | `conflict` | `row_version` lỗi thời, một trạng thái không cho phép thay đổi, hoặc `Idempotency-Key` được dùng lại với body khác | Đọc lại resource, rồi quyết định |
| 409 | `session_input_pending` | Input trước đó vẫn đang được gửi | Chờ; không gửi lại với key mới |
| 409 | `session_input_expired` | Thời hạn tiếp nhận input đã hết | Kiểm tra lịch sử trước khi gửi lại |
| 409 | `session_environment_unavailable` | Môi trường thực thi không khả dụng | Chờ hoặc tạo một Session mới |
| 413 | `request_too_large` | Body request, hoặc cấu hình Session được cố định từ nó, vượt quá giới hạn kích thước | Gửi body nhỏ hơn; không thử lại nếu không thay đổi |
| 429 | `quota_exceeded` | Đã vượt quota của Agents | Thử lại sau |
| 502 | `executor_rejected`, `executor_contract_error` | Lớp thực thi từ chối request hoặc trả lời bất ngờ | Kiểm tra cấu hình Agent, rồi thử lại |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Một dependency tạm thời không khả dụng | Thử lại với backoff và cùng `Idempotency-Key` |

`skill_runtime_incompatible` cũng có thể xuất hiện; nó được trả về dưới dạng 503 với thông báo `internal error`.

## Lỗi khi streaming {#streaming-failures}

Sau khi một phản hồi streaming đã bắt đầu, một lỗi có thể xuất hiện trong định dạng stream của giao thức thay vì dưới dạng một
HTTP status mới. Hãy coi stream là chưa hoàn chỉnh, đóng nó lại, giữ lại mọi nội dung một phần mà ứng dụng cần, và
chỉ thử lại khi request an toàn để lặp lại.

## Xem thêm {#see-also}

- [Mã lỗi](/api-reference/errors) — các định dạng phản hồi công khai và các HTTP status phổ biến
- [Giới hạn tốc độ](/guides/rate-limiting) — xử lý 429 và làm mượt request
- [Lỗi và thử lại](/guides/error-handling) — các mẫu triển khai
- [Xác thực](/api-reference/authentication) — credential được hỗ trợ và vòng đời key
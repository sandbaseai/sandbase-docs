---
i18nSource: 1ca587f67952664e
title: Xác thực API
description: Xác thực các API của SandBase bằng Bearer token và các header khóa API tương thích với giao thức được hỗ trợ.
---

# Xác thực {#authentication}

SandBase sử dụng API key để xác thực các yêu cầu API công khai. Trang này trình bày các phương thức tích hợp được hỗ trợ và
các thực hành quản lý khóa. Xác thực Console và các API nội bộ của nó không thuộc hợp đồng API công khai.

## Các phương thức xác thực {#authentication-methods}

Các endpoint chuẩn `/v1/*` của SandBase yêu cầu Bearer token. Các thao tác tương thích với Anthropic Messages và Google Gemini cũng chấp nhận các vị trí API key tương thích với SDK gốc của chúng.

### Bearer token {#bearer-token}

Bao gồm key trong header `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Đây là phương thức chuẩn được các SDK tương thích với OpenAI sử dụng.

### Anthropic Messages: header x-api-key {#anthropic-messages-x-api-key-header}

Bao gồm key trong header `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Header này chỉ được hỗ trợ bởi `POST /v1/messages`. Các endpoint công khai khác không trích xuất nó; hãy dùng xác thực Bearer
cho Chat Completions, `/v1/run`, và các API tài nguyên.

### Độ ưu tiên {#priority}

Chỉ với `POST /v1/messages`, `x-api-key` sẽ được ưu tiên khi cả hai header đều có mặt.

### API key tương thích với Google Gemini {#google-gemini-compatible-api-keys}

Các thao tác Gemini GenerateContent và Interactions chấp nhận `x-goog-api-key`, `Authorization: Bearer …`, hoặc tham số truy vấn `key`, theo thứ tự ưu tiên đó. Nên dùng header vì thông tin xác thực trong query string có thể xuất hiện trong log và lịch sử trình duyệt. Xem [Google Gemini](/api-reference/gemini-generate-content) và [Gemini Interactions](/api-reference/gemini-interactions) để biết các đường dẫn được hỗ trợ.

### Logic trích xuất {#extraction-logic}

Các endpoint chuẩn chỉ đọc `Authorization: Bearer <key>`. Middleware Anthropic Messages đọc `x-api-key`
trước rồi mới dự phòng sang header Bearer. Tài nguyên của nền tảng Agents chấp nhận `Authorization: Bearer` hoặc
`X-API-Key` (xem bên dưới). [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) cũng chấp nhận cả hai
header và dùng header Bearer khi cả hai cùng có mặt. Thiếu thông tin xác thực được hỗ trợ sẽ trả về `401 Unauthorized`.

### Tài nguyên nền tảng Agents {#agents-platform-resources}

`/v1/agents*` (bao gồm `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
và `/v1/skills*` chấp nhận key trong một trong hai header:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Nếu cả `Authorization: Bearer` và `X-API-Key` đều được gửi, chúng phải chứa cùng một key; các giá trị khác nhau sẽ trả về `401 unauthorized`. Việc lặp lại bất kỳ header nào cũng trả về 401.
- `OpenAI-Beta` là tùy chọn. Nếu có, nó phải là `agents=v1`.
- Yêu cầu đọc cần quyền `agents.read` và yêu cầu ghi cần `agents.write`. Các key chuẩn do Console tạo có cả hai. Các key có phạm vi do SandBase cấp, như key CLI Login, sẽ trả về `403 insufficient_scope`.
- `402 spending_limit_exceeded` có nghĩa là giới hạn chi tiêu của key hoặc số dư của tổ chức đã cạn.
- Các lỗi sử dụng [Agents error envelope](/api-reference/errors#agents-platform-errors), không phải dạng phẳng `{"error": "…"}` được hiển thị bên dưới.

## Định dạng API key {#api-key-format}

Các API key mới do Console tạo có định dạng này:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Thành phần | Mô tả |
|-----------|-------------|
| `sk-` | Tiền tố "secret key" chuẩn |
| `xxxx...` | 64 ký tự thập lục phân được tạo từ 32 byte ngẫu nhiên |

Các key cũ `sk-sb-...` vẫn có thể dùng cho đến khi hết hạn hoặc bị thu hồi. Client nên coi key là chuỗi mờ đục
thay vì từ chối thông tin xác thực dựa trên tiền tố hoặc độ dài của nó.

::: warning
Không bao giờ để lộ API key của bạn trong mã phía client, kho lưu trữ công khai, hoặc log. Hãy coi nó như mật khẩu.
:::

## Tạo API key {#create-api-keys}

### Qua Console {#via-console}

1. Đăng nhập vào [SandBase Console](https://www.sandbase.ai/console)
2. Mở **Developer → API Keys**
3. Nhấp **New key**
4. Đặt cho key một tên mô tả (ví dụ: "Production Backend", "Development")
5. Sao chép key ngay lập tức — nó sẽ không được hiển thị lại

### Thuộc tính key {#key-properties}

| Thuộc tính | Mô tả |
|----------|-------------|
| Name | Nhãn dễ đọc để nhận diện |
| Organization | Tổ chức mà key này thuộc về |
| Enabled | Key có đang hoạt động hay không |
| Spending Limit | Giới hạn chi tiêu tùy chọn cho từng key |
| Expires At | Ngày hết hạn tùy chọn |
| Created At | Thời điểm key được tạo |

Các key chuẩn do Console tạo sử dụng quyền truy cập cấp tổ chức vào API công khai đã được tài liệu hóa. Thông tin xác thực do SandBase cấp, như key CLI Login, có thể mang phạm vi bị giới hạn. Console không hiển thị các phạm vi do người dùng chọn cho các key chuẩn.

## Vòng đời của key {#key-lifecycle}

### Xoay vòng {#rotation}

Để xoay vòng một key:

1. Tạo một key mới trong Console
2. Cập nhật ứng dụng của bạn để dùng key mới
3. Xác minh key mới hoạt động trong môi trường production
4. Thu hồi key cũ

::: tip
Luôn tạo key mới trước khi thu hồi key cũ để tránh gián đoạn dịch vụ.
:::

### Thu hồi {#revocation}

Các key đã bị thu hồi không thể xác thực các yêu cầu mới. API trả về `401 Unauthorized` với thông báo:

```json
{"error":"API key has been revoked"}
```

### Hết hạn {#expiration}

Key có thể tùy chọn có ngày hết hạn. Các key đã hết hạn trả về `401 Unauthorized` với thông báo:

```json
{"error":"API key has expired"}
```

## Yêu cầu xác thực của endpoint {#endpoint-authentication-requirements}

| Endpoint | Phương thức xác thực | Mô tả |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI-compatible Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Tài nguyên nền tảng Agents |

SandBase Console sử dụng một luồng xác thực trình duyệt riêng. Các yêu cầu nội bộ của nó không phải là các endpoint công khai được hỗ trợ và không được dùng bởi các tích hợp.

## Cô lập tổ chức {#organization-isolation}

API key được gán phạm vi theo một tổ chức. Khi bạn xác thực bằng một key:

- Bạn chỉ có thể truy cập các tài nguyên thuộc về tổ chức của bạn
- Việc sử dụng và thanh toán được theo dõi theo từng tổ chức

## Phản hồi lỗi {#error-responses}

| HTTP Status | Thông báo | Nguyên nhân |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Không cung cấp key |
| 401 | `invalid API key` | Key không được tìm thấy trong cơ sở dữ liệu |
| 401 | `API key has been revoked` | Key đã bị vô hiệu hóa |
| 401 | `API key has expired` | Key đã quá ngày hết hạn |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Đã chạm giới hạn chi tiêu ở cấp key; kiểm tra hợp đồng lỗi đã được tài liệu hóa của endpoint |
| 403 | `API key is not authorized for this endpoint` | Dùng key có phạm vi trên một endpoint nằm ngoài phạm vi của nó |

Các thông báo này xuất hiện trong body phẳng `{"error":"<message>"}`, ngoại trừ lỗi phạm vi `403`. Trên các endpoint model và account
thì chúng dùng `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
trên các tài nguyên nền tảng Agents chúng dùng [Agents error envelope](/api-reference/errors#agents-platform-errors) với
`code` `insufficient_scope`.
## Thực hành bảo mật tốt nhất {#security-best-practices}

### Nên làm {#do}

- **Lưu khóa trong biến môi trường** — Không bao giờ hardcode khóa trong mã nguồn
- **Dùng khóa riêng cho từng môi trường** — Các khóa khác nhau cho dev, staging, production
- **Đặt ngày hết hạn** — Chọn khoảng thời gian xoay vòng phù hợp với chính sách bảo mật của bạn
- **Theo dõi mức sử dụng** — Kiểm tra Console để phát hiện hoạt động bất thường
- **Chỉ dùng khóa tiêu chuẩn cho các workload cần truy cập API công khai** — Giữ thông tin xác thực CLI Login có phạm vi trong luồng được quản lý của chúng

### Không nên làm {#don-t}

- **Không commit khóa vào version control** — Thêm `.env` vào `.gitignore`
- **Không dùng chung một khóa cho các ứng dụng không liên quan** — Khóa riêng giúp xoay vòng và ứng phó sự cố an toàn hơn
- **Không để lộ khóa trong mã phía client** — Luôn proxy qua backend của bạn
- **Không ghi log API keys** — Che/mask khóa trong application logs

### Ví dụ biến môi trường {#environment-variable-example}

::: code-group

```bash [.env]
SANDBASE_API_KEY=sk-your-api-key
```

```python [Python]
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SANDBASE_API_KEY"],
    base_url="https://api.sandbase.ai/v1"
)
```

```javascript [JavaScript]
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.SANDBASE_API_KEY,
  baseURL: 'https://api.sandbase.ai/v1',
});
```

:::

## Giới hạn tốc độ theo khóa {#rate-limiting-by-key}

Giới hạn yêu cầu được đặt theo từng organization dựa trên cấp độ tài khoản của nó và được chia sẻ bởi tất cả API keys của nó, vì vậy việc tạo thêm
khóa không làm tăng chúng. API không gửi các header về quota còn lại.

Xem [Giới hạn tốc độ](/guides/rate-limiting) để biết chi tiết về giới hạn và cách xử lý phản hồi 429.
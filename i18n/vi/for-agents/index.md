---
i18nSource: eadadb3edba4094d
title: Tài liệu có thể đọc bởi AI
description: Mọi thứ một AI agent cần để khám phá và sử dụng SandBase API — bản tóm tắt một trang.
---

# Tổng quan API thân thiện với AI {#ai-friendly-api-overview}

::: info Hợp đồng phiên
Một Session (`ses_*`) chạy một phiên bản Agent đã lưu; hãy tạo trực tiếp bằng `POST /v1/agents/sessions`. Các thể hiện runtime vẫn là nội bộ và không bao giờ được trả về.
:::

> Một tài liệu tham khảo ngắn gọn cho cả con người và các Agent AI. Đối với các phiên bản văn bản thuần được tối ưu cho việc nạp vào LLM, xem [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## SandBase là gì? {#what-is-sandbase}

SandBase là một nền tảng hạ tầng Agent AI. Một khóa API có thể truy cập các Models và APIs đã bật trên nhiều lĩnh vực ngôn ngữ, hình ảnh, video, âm thanh, tìm kiếm và dữ liệu, cùng với các quy trình làm việc Agent. Hãy khám phá danh mục hiện tại thay vì dựa vào một con số cố định.

## URL gốc của API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Xác thực {#authentication}

Tất cả yêu cầu đều cần một Bearer token:

```
Authorization: Bearer sk-YOUR_KEY
```

Lấy khóa của bạn tại [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Ví dụ nhanh {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## API cốt lõi {#core-apis}

| Phương thức | Tuyến | Mô tả |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | Chat tương thích OpenAI; các khả năng tùy chọn phụ thuộc vào model được chọn |
| `POST` | `/v1/messages` | API messages tương thích Anthropic |
| `POST` | `/v1/run` | Gửi một lần tạo model bằng schema riêng của model đó |
| `GET` | `/v1/run/{id}` | Thăm dò trạng thái tạo bất đồng bộ và truy xuất kết quả |
| `GET` | `/v1/models` | Liệt kê các model logic đã bật; mặc định là loại LLM |
| `GET` | `/v1/models/{id_or_name}` | Lấy chi tiết model, schema, khả năng và giá |
| `GET` | `/v1/tasks/{task_id}/cost` | Lấy chi phí và mức sử dụng của task |

## Nhóm API bổ sung {#additional-api-groups}

Ngoài các API tạo sinh cốt lõi, SandBase cung cấp các API để quản lý vòng đời Agent. Xem [Hướng dẫn AI API](./full) cho các quy trình làm việc phổ biến và [đặc tả OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) cho toàn bộ hợp đồng.

| Nhóm | Tuyến chính | Mục đích |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Tạo và tạo phiên bản cho các định nghĩa Agent đã lưu |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Chạy một Agent, gửi đầu vào và phát trực tiếp các sự kiện |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Các gói hướng dẫn có phiên bản mà Agents gắn vào |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Các công cụ MCP HTTPS từ xa và các Bearer token chỉ ghi của chúng |

Các tài nguyên nền tảng Agents chấp nhận `Authorization: Bearer` hoặc `X-API-Key` và trả về `{"error":{"type","code","param","message"}}` khi thất bại.

## Mô hình giá {#pricing-model}

Trả theo mức sử dụng. Giá phụ thuộc vào model và có thể thay đổi độc lập với trang này:

- **Giá model**: đọc công thức và đơn vị hiện tại của model đã chọn từ `model_card`
- **Giá token**: có thể bao gồm các thành phần input, output, cache hoặc reasoning khi model đó khai báo
- **Phương tiện và các thao tác khác**: có thể dùng đơn vị theo mỗi yêu cầu, thời lượng, độ phân giải hoặc các đơn vị riêng của model khác
- **API dữ liệu** (search, social, scraping, e-commerce, finance): mỗi tổ chức có 100 lượt gọi miễn phí mỗi ngày UTC, dùng chung trên tất cả API dữ liệu đủ điều kiện; sau đó, các lượt gọi được tính phí theo mỗi lần gọi, không bị chặn. Trong MCP, các công cụ đủ điều kiện hiển thị `pricing.free_quota` trong `sandbase_inspect`, và `sandbase_account` trả về `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Xem [Lượt gọi API miễn phí hằng ngày](/guides/billing#daily-free-api-calls).

Khám phá model ID hiện tại bằng `GET /v1/models`, rồi kiểm tra `GET /v1/models/{id_or_name}` trước khi gửi yêu cầu. Đừng giả định rằng giá hoặc chiết khấu cache được chia sẻ giữa các nhà cung cấp.

Khi một thao tác trả về task ID, hãy kiểm tra chi phí đã ghi nhận của nó:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Giới hạn tốc độ {#rate-limits}

Giới hạn mỗi phút cho các yêu cầu LLM, hình ảnh và free-model, cùng với giới hạn đồng thời, phụ thuộc vào
cấp tài khoản của tổ chức và được chia sẻ bởi tất cả các API key của tổ chức đó. Xem [Giới hạn tốc độ](/guides/rate-limiting#default-limits-by-account-level). Phản hồi `429` không bao gồm quota hoặc header `Retry-After`; hãy dùng backoff hàm mũ có giới hạn kèm jitter. Xem [Hướng dẫn lỗi](./errors).

---

## Đọc thêm {#further-reading}

- [Hướng dẫn AI API](./full) — các quy trình làm việc cốt lõi, dạng request/response và ví dụ curl
- [Models & Pricing](./models) — khám phá model trực tiếp, giá và hướng dẫn về khả năng
- [Hướng dẫn lỗi](./errors) — các dạng phản hồi đã được tài liệu hóa, xử lý HTTP và an toàn khi thử lại
- [Đặc tả OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 có thể đọc bằng máy

## Phiên bản văn bản thuần (dành cho các Agent AI) {#plain-text-versions-for-ai-agents}

| Tệp | URL | Nội dung |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Tóm tắt ngắn gọn (~60 dòng) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Hướng dẫn API mở rộng dành cho AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Đặc tả OpenAPI 3.1 có thể đọc bằng máy |
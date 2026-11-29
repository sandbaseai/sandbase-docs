---
i18nSource: 9b70935eb68b9dc1
title: Giá và mức sử dụng
description: Tìm giá mô hình hiện tại, xem chi phí tác vụ và quản lý thanh toán SandBase an toàn.
---

# Định giá và sử dụng {#pricing-and-usage}

SandBase sử dụng mô hình thanh toán trả theo mức dùng. Khả dụng của model, công thức giá, hệ số cache và các khoản
phí theo từng năng lực có thể thay đổi độc lập, vì vậy các tích hợp nên đọc metadata trực tiếp thay vì dựa vào các
bảng giá đã sao chép.

## Cuộc gọi API miễn phí hằng ngày {#daily-free-api-calls}

Mỗi tổ chức nhận 100 cuộc gọi API dữ liệu miễn phí (tìm kiếm, social, scraping, e-commerce, finance) mỗi ngày UTC.
Hạn mức này được chia sẻ bởi tất cả các API dữ liệu đủ điều kiện và tất cả các key của tổ chức, và được đặt lại lúc
00:00 UTC. LLMs và các model media không đủ điều kiện. Một số API dữ liệu cũng không đủ điều kiện: các endpoint đắt
hơn hoặc tính giá theo công thức, như một số endpoint batch, endpoint crawl, Xiaohongshu PGY, và các route
`kol-*` của Douyin Xingtu, sẽ được tính phí ngay từ cuộc gọi đầu tiên. Để kiểm tra một tool, hãy chạy
`sandbase_inspect`: các tool đủ điều kiện sẽ có `pricing.free_quota`, còn các tool không có trường này thì luôn bị
tính phí.

- Các cuộc gọi trong phạm vi hạn mức sẽ không bị tính phí, và một tổ chức có số dư bằng 0 vẫn có thể sử dụng chúng.
- Sau cuộc gọi thứ 100, các cuộc gọi đủ điều kiện vẫn tiếp tục hoạt động và được tính phí theo từng cuộc gọi với mức
  giá mà tool hiển thị. Chúng không bị từ chối hoặc giới hạn tốc độ vì hạn mức đã dùng hết.
- Các cuộc gọi chưa dùng sẽ không được chuyển sang ngày hôm sau.

Trong [SandBase MCP tools](/setup/), `sandbase_inspect` đánh dấu các tool đủ điều kiện bằng `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` trả về hạn mức hôm nay dưới dạng `free_api_quota` với
`daily_limit`, `used_today`, `remaining`, và `resets_at`; `used_today` và `remaining` bị lược bỏ khi số lượng tạm
thời không khả dụng. Sau khi một lần chạy được chốt, `sandbase_run` và `sandbase_run_get` báo cáo
`free_quota_status`: `free` (được bao phủ bởi hạn mức), `overage` (bị tính phí sau khi hạn mức đã dùng hết), hoặc
`degraded` (không bị tính phí vì số lượng hạn mức không khả dụng).

## Quản lý thanh toán trong Console {#manage-billing-in-the-console}

Dùng **Developer → Billing** để xem số dư, mua credits, thiết lập tự động nạp tiền, đổi coupon, và quản lý các cài
đặt thanh toán có sẵn cho tổ chức của bạn. Mở **Developer → Activities → Usage** để xem tổng hợp request, token,
và chi phí ở cấp tổ chức.

::: info Ranh giới API công khai
Các endpoint về số dư, nạp tiền, xuất billing, và usage toàn tổ chức hiện chưa thuộc API công khai được hỗ trợ.
Không tự động hóa các request mạng của Console hoặc phụ thuộc vào các route nội bộ của Console.
:::

## Đọc giá model hiện tại {#read-current-model-pricing}

Trước tiên, hãy khám phá một model đã được bật:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Sau đó yêu cầu model card đầy đủ của nó:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Endpoint danh sách được tối ưu cho việc khám phá và cố ý bỏ qua các giá chi tiết về token, cache, và reasoning.
Đọc giá chi tiết của model đã chọn từ `model_card` trong phản hồi chi tiết. Không có công thức chung nào áp dụng
cho mọi LLM, model media, model embedding, hoặc năng lực API.

## Kiểm tra chi phí đã ghi nhận của một task {#check-one-task-s-recorded-cost}

Khi một operation trả về task ID, hãy truy vấn bản ghi chốt của nó:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Phản hồi phân biệt `cost` hiện tại với `estimated_cost` và cho biết việc chốt đã là cuối cùng hay chưa. Không dùng
`cost` cho đối soát thanh toán cho đến khi `settled` là `true`. Bản ghi task là dữ liệu tra cứu vận hành chứ không
phải sổ cái kế toán. Hãy dùng các bản ghi thanh toán và các file CSV xuất ra có sẵn trong **Developer → Activities →
Usage** để đối soát và lưu trữ dài hạn.

## Thực hành kiểm soát chi phí {#cost-control-practices}

- Giải quyết model card hiện tại trước khi khởi chạy một workload mới.
- Kiểm tra `capability_tags`, `supported_modes`, và `unified_schema`; các phương án thay thế rẻ hơn chỉ hữu ích khi
  chúng hỗ trợ hành vi input và output cần thiết.
- Giới hạn ngữ cảnh prompt không cần thiết và đặt giới hạn output-token phù hợp khi model đã chọn hỗ trợ điều đó.
- Xem caching là đặc thù của từng model. Kiểm tra model card và các trường usage trả về thay vì giả định một mức
  giảm giá trên toàn provider.
- Chỉ ghi lại task ID cho việc tra cứu chi phí task; với công việc bất đồng bộ `/v1/run`, hãy ghi lại run ID mờ được
  trả về và chỉ poll `GET /v1/run/{id}` khi status là `pending` hoặc `running`.
- Sử dụng các kiểm soát chi tiêu được hiển thị trong Console cho tổ chức của bạn.

## Lỗi thanh toán {#payment-errors}

Một operation API có thể trả về HTTP `402` khi tổ chức không thể chi trả cho request. Các error envelope khác nhau
theo bề mặt tương thích API, vì vậy hãy xử lý HTTP status và đối tượng lỗi đã được tài liệu hóa thay vì khớp một
chuỗi thông báo cụ thể. Sau khi giải quyết billing trong Console, hãy thử lại theo các quy tắc idempotency và khôi
phục của operation.

Các lần gửi video cũng được kiểm tra theo chi phí ước tính của chúng trước khi bắt đầu. Một lần nạp tiền duy nhất từ
$10 trở lên sẽ nâng cấp account level của bạn, cho phép nhiều task chạy đồng thời hơn và nhiều request hơn mỗi phút.
Xem [Giới hạn đồng thời](/guides/concurrency-limits) và [Giới hạn tốc độ](/guides/rate-limiting).

Xem [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost), và
[Errors](/api-reference/errors) để biết các hợp đồng công khai hiện tại.
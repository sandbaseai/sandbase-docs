---
i18nSource: a10fbae3778d48b2
title: Thanh toán và tín dụng
description: Xem số dư tổ chức SandBase, mua tín dụng bằng Stripe hoặc Airwallex, thiết lập tự động nạp tiền, đổi coupon và hiểu các kiểm soát chi tiêu của API key.
---

# Thanh toán và tín dụng {#billing-and-credits}

Trang này bao gồm quản lý thanh toán trong [SandBase Console](https://www.sandbase.ai/console). Để xem mức giá và tối ưu hóa chi phí, hãy xem [Pricing](/guides/billing).

SandBase tính phí các workload được hỗ trợ từ số dư của tổ chức. Giá hiện tại, ưu đãi, nhà cung cấp thanh toán,
số tiền nạp tối thiểu và khả năng khả dụng theo khu vực được hiển thị trong Console và có thể thay đổi độc lập với
hướng dẫn này.

## Số dư {#balance}

Mở [Developer → Billing](https://www.sandbase.ai/console/billing). Trang **Credits** hiển thị của tổ chức đang hoạt động:

| Mục | Ý nghĩa |
|------|---------------|
| **Available balance** | Sẵn sàng để dùng trên Models và APIs |
| **Credit limit** | Hạn mức chi tiêu của workspace |
| **Current level** | Cấp tài khoản, xác định [concurrency](/guides/concurrency-limits) và [rate limits](/guides/rate-limiting) mỗi phút |

Số dư này cũng xuất hiện trên thẻ **Balance** của Console Dashboard và trong phần đầu trang của site khi bạn đã đăng nhập.
Hãy xem Console là nguồn thông tin chính thức cho các chương trình khuyến mãi và điều khoản thanh toán; không tự động hóa các yêu cầu mạng nội bộ của nó.

## Mua tín dụng {#buy-credits}

1. Mở [Billing](https://www.sandbase.ai/console/billing) và xác nhận **Credits go to** hiển thị workspace mà bạn muốn nạp tiền.
2. Trong **Buy credits**, chọn một số tiền đặt sẵn hoặc nhập **Custom amount** bằng USD. Mức nạp tối thiểu được hiển thị trên trang.
3. Nếu có nhiều hơn một **Payment provider** được cung cấp, hãy chọn **Stripe** (thẻ và ví toàn cầu) hoặc **Airwallex** (thẻ và phương thức thanh toán địa phương).
4. Xem lại **Pay**, **Bonus**, và **Receive** trong phần xem trước, rồi chọn **Continue with Stripe** (hoặc nhà cung cấp bạn đã chọn) và hoàn tất quy trình thanh toán được lưu trữ.
5. Xác nhận số dư đã cập nhật trong **Credit transactions** trước khi bắt đầu một workload nhạy cảm về chi phí.

SandBase không bao giờ lưu thông tin thẻ; nhà cung cấp sẽ lưu trữ trang thanh toán.

### Thưởng nạp lần đầu {#first-top-up-bonus}

Khi tài khoản và workspace chưa từng nạp tiền, **Current offers** sẽ hiển thị thưởng nạp lần đầu. Trang này nêu
phần trăm thưởng và mức trần của nó. Mỗi tài khoản và mỗi workspace chỉ áp dụng một lần thưởng, và hoàn tiền sẽ thu hồi phần thưởng
theo tỷ lệ tương ứng. Phần thưởng xuất hiện như một dòng riêng trong **Credit transactions**.

## Tự động nạp {#auto-top-up}

**Auto Top-up** nạp lại số dư bằng thẻ đã lưu khi số dư giảm xuống dưới một ngưỡng. Hiện tại tính năng này chỉ hỗ trợ Stripe
và chỉ chủ sở hữu workspace cùng quản trị viên mới có thể quản lý.

1. Trong **Payment cards**, chọn **Add Card** và lưu thẻ trong Stripe.
2. Chọn **Turn on auto top-up**, rồi đặt **When balance goes below**, **Top-up amount**, tùy chọn **Monthly limit**, và thẻ.
3. Chọn **I authorize these automatic charges** và xác nhận.

Khi đạt đến giới hạn hàng tháng, auto top-up sẽ dừng trong phần còn lại của tháng dương lịch (UTC). Các khoản phí tự động
xuất hiện trong **Credit transactions** với kênh `Auto top-up · Stripe`.

## Đổi coupon {#redeem-a-coupon}

Nhập **Coupon code** trong **Redeem a coupon**, rồi chọn **Redeem credit**. Coupon chỉ áp dụng cho workspace đang hoạt động,
vì vậy hãy xác nhận tổ chức đã chọn trước.

## Kiểm soát chi tiêu {#spending-controls}

| Kiểm soát | Phạm vi | Hành vi |
|---------|-------|----------|
| Ranh giới tài trợ của tổ chức | Toàn bộ org | Số dư khả dụng cộng với bất kỳ credit limit nào đã cấu hình; một yêu cầu không được tài trợ có thể trả về HTTP 402 |
| Giới hạn chi tiêu của key | Mỗi API key | Hạn mức tùy chọn cho từng key, bị giới hạn bởi số dư org |
| Giới hạn hàng tháng của auto top-up | Toàn bộ org | Giới hạn các khoản phí tự động theo từng tháng dương lịch (UTC) |

Để đặt giới hạn chi tiêu cho từng key, xem [API Keys](/getting-started/api-keys).

## Hoạt động và Phân tích {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) có hai tab:

- **Request History** liệt kê từng yêu cầu riêng lẻ với API key, model, status, latency, và cost.
- **Usage** hiển thị số yêu cầu và chi phí trong 7 hoặc 30 ngày, **Model APIs by Archived Spend**, và **Billing Records**. Cả hai bảng đều có **Export CSV**. Bản xuất billing-records bao gồm cột **Free Quota** đánh dấu các cuộc gọi được miễn theo hạn mức miễn phí hằng ngày.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) bổ sung **Overview**, **Cost analysis**, và
**Health diagnostics** cho 7 hoặc 30 ngày UTC hoàn chỉnh gần nhất.

Để xem giá công khai và hợp đồng chi phí tác vụ, hãy xem [Pricing and Usage](/guides/billing) và
[Get Task Cost](/api-reference/tasks/cost).
---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: Tạo video Seedance 2.0 và 2.5 thông qua giao thức tác vụ Volcengine Ark Contents Generations, bao gồm đầu vào, polling, tính phí và Media Assets.
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: Gửi một tác vụ video Seedance. Gửi thành công trả về HTTP 200 và một SandBase task id.
  groups:
    - title: Request body
      fields:
        - name: model
          type: string
          required: true
          description: "Supported model identifier: bytedance/seedance/2.0-official or bytedance/seedance/2.5-official."
        - name: content
          type: array
          required: true
          description: Văn bản đã nhập và các đầu vào media tùy chọn. Dạng của từng mục được mô hình xác thực.
        - name: duration
          type: integer
          required: false
          description: Được chuyển tiếp nguyên trạng tới mô hình. Áp dụng xác thực của mô hình.
        - name: resolution
          type: string
          required: false
          description: Được chuyển tiếp nguyên trạng tới mô hình. Áp dụng xác thực của mô hình.
        - name: ratio
          type: string
          required: false
          description: Được chuyển tiếp nguyên trạng tới mô hình. Áp dụng xác thực của mô hình.
        - name: generate_audio
          type: boolean
          required: false
          description: Được chuyển tiếp nguyên trạng tới mô hình. Yêu cầu âm thanh được tạo khi được hỗ trợ.
  examples:
    - label: Text to video
      language: bash
      code: |-
        curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
          -H "Authorization: Bearer $SANDBASE_API_KEY" \
          -H "Content-Type: application/json" \
          -d '{
            "model": "bytedance/seedance/2.0-official",
            "content": [{"type": "text", "text": "A paper boat crossing a rain puddle"}],
            "duration": 5,
            "resolution": "720p"
          }'
  response:
    status: 200 OK
    code: '{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }'
---

<ApiReferencePage />

## Hướng dẫn Seedance {#seedance-guide}

Seedance tạo video từ văn bản, khung hình mở đầu và kết thúc, cùng các tham chiếu đa phương thức như hình ảnh, video và
âm thanh. Hãy dùng nó cho mọi thứ, từ một clip text-to-video đơn giản đến một cảnh quay có chỉ đạo, theo dõi chủ thể hình ảnh,
chuyển động camera và nhạc nền.

Quá trình tạo là bất đồng bộ. Gửi một tác vụ, rồi thăm dò cho đến khi nó đạt trạng thái cuối.

## Chọn một model {#choosing-a-model}

| `model` | Phù hợp nhất cho | Độ phân giải đầu ra |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | Phân phối 1080p và độ phân giải đầu ra cao nhất hiện có | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | Tạo với chi phí thấp hơn khi 480p hoặc 720p là đủ | 480p, 720p |

Cả hai model đều chấp nhận cùng một đầu vào đa phương thức và hỗ trợ các quy trình text-to-video, image-to-video, và tham chiếu đa phương thức
trong cùng một dạng yêu cầu. Chọn `2.0-official` khi 480p hoặc 720p đáp ứng nhu cầu của bạn và bạn muốn tùy chọn giá thấp hơn.
Chọn `2.5-official` khi bạn cần 1080p.

## Tham chiếu API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

Không hỗ trợ liệt kê tác vụ, hủy hoặc xóa tác vụ. Lưu `id` của tác vụ đã trả về để truy xuất kết quả.

Xác thực mọi yêu cầu bằng cùng API key đã dùng để tạo tác vụ:

```
Authorization: Bearer $SANDBASE_API_KEY
```

Giá trị `model` phải khớp với một trong các tên trong [Chọn một model](#chọn-một-model). Thăm dò là cách được hỗ trợ để
nhận kết quả; đừng dựa vào `callback_url` cho endpoint này.

## Bắt đầu nhanh {#quickstart}

Gửi một tác vụ:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "A slow cinematic push across an alpine lake at sunrise"}
    ],
    "ratio": "16:9",
    "resolution": "720p",
    "duration": 5,
    "generate_audio": true
  }'
```

```json
{ "id": "158d2649-e01d-45b9-b88a-ef3c450c601c" }
```

Thăm dò tác vụ với `id` đó mỗi 5 đến 10 giây cho đến khi `status` là `succeeded`, `failed`, `expired`, hoặc `cancelled`:

```bash
curl https://api.sandbase.ai/api/v3/contents/generations/tasks/158d2649-e01d-45b9-b88a-ef3c450c601c \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "158d2649-e01d-45b9-b88a-ef3c450c601c",
  "model": "bytedance/seedance/2.5-official",
  "status": "succeeded",
  "created_at": 1787059000,
  "updated_at": 1787059150,
  "content": { "video_url": "https://media.sandbase.ai/files/158d2649.../0.mp4" },
  "usage": { "completion_tokens": 108900, "total_tokens": 108900 }
}
```

Video đã tạo có tại `content.video_url`.

## Chọn một quy trình đầu vào {#choose-an-input-workflow}

API hỗ trợ bảy quy trình đầu vào phổ biến. Mỗi mục trong `content` có một `type`; sự kết hợp giữa các loại mục và
vai trò sẽ chọn quy trình:

| Mục tiêu | Kết hợp `content` | Dùng khi |
| --- | --- | --- |
| Text to video | Text | Cảnh có thể được mô tả hoàn toàn trong prompt |
| Animate một khung hình mở đầu | Text (tùy chọn) + image với `first_frame` | Khung hình đầu tiên phải khớp với một hình ảnh được cung cấp |
| Chuyển tiếp giữa hai khung hình | Text (tùy chọn) + `first_frame` + `last_frame` | Cảnh quay cần một phần mở đầu và kết thúc có kiểm soát |
| Theo một tham chiếu hình ảnh | Text (tùy chọn) + image với `reference_image` | Một chủ thể, sản phẩm, trang phục hoặc phong cách hình ảnh cần vẫn dễ nhận ra |
| Theo chuyển động hoặc ngôn ngữ camera | Text (tùy chọn) + video với `reference_video` | Chuyển động, nhịp thời gian, nhịp dựng hoặc chuyển động camera đến từ một clip tham chiếu |
| Thêm tham chiếu âm thanh | Text/image/video + audio với `reference_audio` | Đối thoại, nhạc, giọng nói hoặc thiết kế âm thanh nên dẫn dắt kết quả |
| Chỉ đạo đa phương thức đầy đủ | Text + image + video + audio references | Các tài sản khác nhau kiểm soát ngoại hình, chuyển động và âm thanh trong một cảnh quay |

Âm thanh không thể đứng một mình. Mọi yêu cầu có bao gồm một mục âm thanh cũng phải bao gồm ít nhất một mục text, image, hoặc video.

### Dạng của mục content {#content-item-shapes}

```json
{ "type": "text", "text": "A puppy running across a sunlit lawn" }
```

```json
{ "type": "image_url", "image_url": { "url": "https://example.com/ref.jpg" }, "role": "reference_image" }
```

```json
{ "type": "video_url", "video_url": { "url": "https://example.com/ref.mp4" }, "role": "reference_video" }
```

```json
{ "type": "audio_url", "audio_url": { "url": "https://example.com/bgm.mp3" }, "role": "reference_audio" }
```

`role` cho biết model nên dùng tài sản như thế nào:

| Tài sản | `role` | Tác dụng |
| --- | --- | --- |
| Image | `first_frame` | Dùng hình ảnh làm khung hình mở đầu |
| Image | `last_frame` | Dùng hình ảnh làm khung hình kết thúc; bao gồm một `first_frame` trong cùng yêu cầu |
| Image | `reference_image` | Tham chiếu chủ thể, bố cục, sản phẩm, trang phục hoặc phong cách hình ảnh |
| Video | `reference_video` | Tham chiếu chuyển động, cách quay, nhịp thời gian hoặc nhịp dựng |
| Audio | `reference_audio` | Tham chiếu giọng nói, đối thoại, nhạc hoặc thiết kế âm thanh |

Các mục Image chấp nhận либо một URL công khai hoặc một giá trị inline `data:image/...;base64,...`. Các tham chiếu Video và audio nên
dùng URL công khai mà model có thể tải xuống.

Việc bao gồm bất kỳ mục `video_url` nào sẽ đưa yêu cầu vào chế độ video-to-video, điều này làm thay đổi tốc độ token. Xem
[Thanh toán](#thanh-toán).

## Công thức phổ biến {#common-recipes}

Các ví dụ dưới đây cho thấy phần thân yêu cầu. Gửi bất kỳ ví dụ nào trong số đó đến endpoint tạo tác vụ được nêu trong [Bắt đầu nhanh](#bắt-đầu-nhanh).

### Animate một khung hình đầu tiên {#animate-a-first-frame}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "The woman slowly looks up and smiles as the camera gently pushes in"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 5,
  "generate_audio": true
}
```

### Tạo chuyển tiếp từ khung hình đầu đến khung hình cuối {#create-a-first-to-last-frame-transition}

```json
{
  "model": "bytedance/seedance/2.5-official",
  "content": [
    {"type": "text", "text": "A smooth transition from a bright afternoon into a neon-lit night"},
    {"type": "image_url", "image_url": {"url": "https://example.com/first-frame.jpg"}, "role": "first_frame"},
    {"type": "image_url", "image_url": {"url": "https://example.com/last-frame.jpg"}, "role": "last_frame"}
  ],
  "ratio": "adaptive",
  "resolution": "720p",
  "duration": 6
}
```

### Chỉ đạo một cảnh quay với tham chiếu hình ảnh, video và âm thanh {#direct-a-shot-with-image-video-and-audio-references}

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {"type": "text", "text": "First-person fruit tea commercial, camera pushes in on the layered foam"},
      {"type": "image_url", "image_url": {"url": "https://example.com/ref.jpg"}, "role": "reference_image"},
      {"type": "video_url", "video_url": {"url": "https://example.com/ref.mp4"}, "role": "reference_video"},
      {"type": "audio_url", "audio_url": {"url": "https://example.com/bgm.mp3"}, "role": "reference_audio"}
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 11
  }'
```

Dùng prompt để giao một nhiệm vụ rõ ràng cho từng tham chiếu: ví dụ, “giữ nguyên diện mạo sản phẩm từ hình ảnh, dùng
chuyển động camera từ video, và theo nhịp của âm thanh.” Cách này đáng tin cậy hơn việc yêu cầu mọi tài sản
kiểm soát toàn bộ kết quả.

## Viết prompt hiệu quả {#writing-an-effective-prompt}

Một prompt thực tế thường theo thứ tự này:

1. **Chủ thể** — ai hoặc cái gì xuất hiện trong cảnh quay.
2. **Hành động** — điều gì thay đổi hoặc chuyển động.
3. **Bối cảnh** — địa điểm, thời điểm trong ngày, thời tiết và các chi tiết xung quanh.
4. **Phong cách hình ảnh** — điện ảnh, tài liệu, quảng cáo sản phẩm, hoạt hình, v.v.
5. **Camera** — khung hình, cảm giác ống kính, chuyển động camera và các cú cắt.
6. **Âm thanh** — đối thoại, âm nền, nhạc hoặc hiệu ứng khi `generate_audio` được bật.

Hãy nêu rõ điều gì phải giữ ổn định. Ví dụ: “Nhãn sản phẩm vẫn đọc được, camera thực hiện một cú đẩy vào chậm,
không cắt cảnh, âm phòng tự nhiên.” Khi có nhiều tham chiếu, hãy mô tả chất lượng hình ảnh hoặc chuyển động nào
cần lấy từ từng tham chiếu.
## Tùy chọn đầu ra {#output-options}

| Tham số | Kiểu | Mặc định | Giá trị |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` không hỗ trợ `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` chọn tỷ lệ từ đầu vào và prompt |
| `duration` | integer | `5` | 4 đến 15 giây, hoặc `-1` để mô hình tự chọn trong phạm vi được hỗ trợ |
| `generate_audio` | boolean | `true` | Tạo giọng nói, hiệu ứng âm thanh và nhạc nền đồng bộ |
| `seed` | integer | `-1` | `-1` đến `2^32-1`. Cùng prompt và seed sẽ tạo ra đầu ra tương tự, không giống hệt nhau |
| `watermark` | boolean | `false` | Thêm watermark do AI tạo ở góc dưới bên phải |
| `tools` | array | `[]` | `[{"type": "web_search"}]` bật tìm kiếm web trong khi lập kế hoạch cảnh quay |

### Kiểm soát tác vụ {#task-control}

| Tham số | Kiểu | Mặc định | Ghi chú |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | Thời gian chờ của tác vụ tính bằng giây, từ 3600 đến 259200. Tác vụ quá thời gian này sẽ trở thành `expired` |
| `service_tier` | string | `default` | Các mô hình này không hỗ trợ `flex` |
| `safety_identifier` | string | — | Định danh người dùng cuối dạng opaque, tối đa 64 ký tự. Gửi một hash, không phải dữ liệu cá nhân thô |

### Kích thước khung hình {#frame-size}

`resolution` và `ratio` cùng nhau xác định kích thước pixel:

| Độ phân giải | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## Trạng thái tác vụ {#task-status}

| `status` | Ý nghĩa | Cần làm gì |
| --- | --- | --- |
| `queued` | Đã chấp nhận, đang chờ bắt đầu | Tiếp tục polling mỗi 5 đến 10 giây |
| `running` | Đang tạo | Tiếp tục polling |
| `succeeded` | Hoàn tất | Tải xuống `content.video_url` |
| `failed` | Bị từ chối bởi kiểm duyệt nội dung, hoặc mô hình gặp lỗi | Đọc `error.message`. Điều chỉnh prompt trước khi thử lại |
| `expired` | Chạy quá `execution_expires_after` | Gửi lại |
| `cancelled` | Kết thúc trước khi quá trình tạo bắt đầu | Gửi lại |

### Các trường của tác vụ {#task-fields}

| Trường | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | string | id của tác vụ được trả về khi submit |
| `model` | string | Giá trị `model` bạn đã gửi |
| `status` | string | Xem ở trên |
| `created_at` | integer | Unix seconds |
| `updated_at` | integer | Unix seconds. Bằng `created_at` cho đến khi tác vụ hoàn tất |
| `content` | object | Rỗng cho đến khi tác vụ thành công. Chứa `video_url` được tạo ra |
| `usage` | object | Số lượng token. Xem [Thanh toán](#billing) |
| `error` | object | Có mặt đối với `failed` và `expired`. Chứa `code` và `message` |

### Luồng Python hoàn chỉnh {#complete-python-flow}

```python
import os
import time

import requests

BASE_URL = "https://api.sandbase.ai/api/v3/contents/generations/tasks"
HEADERS = {
    "Authorization": f"Bearer {os.environ['SANDBASE_API_KEY']}",
    "Content-Type": "application/json",
}

task = requests.post(
    BASE_URL,
    headers=HEADERS,
    json={
        "model": "bytedance/seedance/2.5-official",
        "content": [
            {
                "type": "text",
                "text": "A quiet shoreline at sunrise, gentle waves, one slow camera push-in",
            }
        ],
        "ratio": "16:9",
        "resolution": "720p",
        "duration": 5,
        "generate_audio": True,
    },
)
task.raise_for_status()
task_id = task.json()["id"]

while True:
    time.sleep(8)
    result = requests.get(f"{BASE_URL}/{task_id}", headers=HEADERS)
    result.raise_for_status()
    data = result.json()
    print(data["status"])

    if data["status"] == "succeeded":
        print(data["content"]["video_url"])
        break
    if data["status"] in {"failed", "expired", "cancelled"}:
        raise RuntimeError(data.get("error", {"message": data["status"]}))
```

## Thanh toán {#billing}

Các mô hình này tính phí dựa trên `usage.completion_tokens`, mà tác vụ báo cáo khi hoàn tất. Tỷ lệ token phụ thuộc vào hai
chiều:

- **Việc đầu vào có bao gồm video hay không.** Các yêu cầu video-to-video, tức là bất kỳ mục `content` nào có kiểu `video_url`, được tính
  phí với tỷ lệ thấp hơn text-to-video.
- **Độ phân giải đầu ra.** Với `2.5-official`, 1080p có mức phí cao hơn 480p và 720p. Tỷ lệ của `2.0-official` không thay đổi
  theo độ phân giải.

`usage` báo cáo `completion_tokens` và `total_tokens`, hiện tại hai giá trị này bằng nhau. Nó rỗng trong khi tác vụ đang chạy.
Xem [lịch sử tài khoản](/api-reference/account/history) của bạn để biết phí thực tế, và
[hướng dẫn giá](/guides/billing) để xem mức giá hiện tại.

## Lỗi {#errors}

Một yêu cầu không hợp lệ sẽ trả về lỗi ngay lập tức. Lỗi trong quá trình tạo sẽ xuất hiện trong tác vụ sau khi polling. Cả hai đều dùng một
đối tượng `error` với `code` có thể đọc bằng máy và `message` dễ đọc bởi con người:

```json
{ "error": { "code": "InvalidParameter", "message": "model is required", "type": "BadRequest" } }
```

| HTTP | `code` | `type` |
| --- | --- | --- |
| 400 | `InvalidParameter` | `BadRequest` |
| 401 | `AuthenticationError` | `Unauthorized` |
| 403 | `PermissionDenied` | `Forbidden` |
| 404 | `ResourceNotFound` | `NotFound` |
| 429 | `RateLimitExceeded` | `TooManyRequests` |
| 500 | `InternalServiceError` | `InternalServerError` |
| 503 | `InternalServiceError` | `ServiceUnavailable` |

Các bước khôi phục thường gặp:

| Kết quả | Nên thử gì |
| --- | --- |
| `400 InvalidParameter` | Kiểm tra tên mô hình, nội dung bắt buộc, roles, resolution, duration, và asset URLs |
| Trạng thái tác vụ `failed` với lỗi kiểm duyệt nội dung | Viết lại prompt hoặc thay thế asset tham chiếu bị gắn cờ trước khi gửi lại |
| Trạng thái tác vụ `expired` | Gửi một tác vụ mới; cân nhắc đặt `execution_expires_after` dài hơn cho clip độ phân giải cao hoặc clip dài |
| `429 RateLimitExceeded` | Tổ chức của bạn đã đạt giới hạn đồng thời video hoặc giới hạn theo phút; xem [Giới hạn đồng thời](/guides/concurrency-limits). Chờ một tác vụ đang chạy hoàn tất, hoặc thử lại với exponential backoff |
| `503 ServiceUnavailable` | Thử lại cùng yêu cầu sau một khoảng trễ ngắn |
## Sử dụng Asset media đã đăng ký {#use-registered-media-assets}

SandBase cung cấp giao thức Asset tương thích chính thức tại `/v1/assets`. Yêu cầu Asset và tham chiếu `asset://`
trả về tuân theo giao thức chính thức, và tham chiếu này được truyền nguyên trạng trong yêu cầu ByteDance Contents
Generations gốc. Cả
`bytedance/seedance/2.5-official` và `bytedance/seedance/2.0-official` đều chấp nhận tham chiếu đó
ở nơi chúng thường chấp nhận một URL HTTP(S) công khai.

Quy trình đầy đủ là:

1. Đăng ký một URL media có thể truy cập với `POST /v1/assets`.
2. Truy vấn `GET /v1/assets/{external_id}` cho đến khi nhà cung cấp báo rằng Asset có thể sử dụng được.
3. Đặt `asset_url` trả về vào một mục `content` của Seedance và gửi tác vụ tạo.

### Các thao tác Asset tương thích chính thức {#official-compatible-asset-operations}

| Method | Path | Mục đích |
| --- | --- | --- |
| `POST` | `/v1/assets` | Đăng ký một URL media có thể truy cập và nhận tham chiếu `asset://` tương thích chính thức |
| `GET` | `/v1/assets/{external_id}` | Đọc trạng thái nhà cung cấp và lấy URL xem trước/tải xuống hiện tại |

API công khai hiện chỉ cung cấp đăng ký và tra cứu. Nhóm Asset, liệt kê, đổi tên, cập nhật và xóa không phải là
các thao tác công khai. Asset thuộc về tổ chức được liên kết với API key.

### Bước 1: đăng ký Asset {#step-1-register-the-asset}

Gửi URL có thể truy cập đến `POST /v1/assets`. `asset_type` phân biệt chữ hoa chữ thường và phải là `Image`, `Video`, hoặc `Audio`:

```bash
curl -X POST https://api.sandbase.ai/v1/assets \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/product-reference.png",
    "asset_type": "Image",
    "name": "Product reference"
  }'
```

Lưu `asset_url` từ phản hồi:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Giá trị sau `asset://` là `external_id` được dùng bởi thao tác tra cứu tương thích chính thức.

### Bước 2: kiểm tra trạng thái sẵn sàng {#step-2-check-readiness}

Truy vấn Asset với `external_id`, không có tiền tố `asset://`:

```bash
curl https://api.sandbase.ai/v1/assets/asset-20260710150403-hx4hf \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "external_id": "asset-20260710150403-hx4hf",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "status": "Active",
  "asset_type": "Image",
  "name": "Product reference",
  "download_url": "https://media.example.com/current-signed-url",
  "created_at": "2026-07-10T15:04:03Z"
}
```

Hãy xem `status` như một giá trị mở do nhà cung cấp định nghĩa, thay vì một enum khép kín. Chờ cho đến khi nhà cung cấp báo
trạng thái có thể sử dụng trước khi gửi tác vụ tạo; một giá trị sẵn sàng phổ biến là `Active`. `download_url` do nhà cung cấp quản lý và
có thể để trống trong khi đang xử lý. Truy vấn Asset lại khi bạn cần URL xem trước hiện tại. Tiếp tục dùng
`asset_url` bền vững trong các yêu cầu Seedance thay vì sao chép `download_url`.

### Bước 3: tạo với Asset {#step-3-generate-with-the-asset}

Đặt `asset_url` vào trường URL khớp với loại media. Ví dụ này dùng hình ảnh đã đăng ký làm
tham chiếu trực quan:

```bash
curl -X POST https://api.sandbase.ai/api/v3/contents/generations/tasks \
  -H "Authorization: Bearer $SANDBASE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "bytedance/seedance/2.5-official",
    "content": [
      {
        "type": "text",
        "text": "Create a cinematic product shot. Keep the bottle shape and label from the reference image."
      },
      {
        "type": "image_url",
        "image_url": {"url": "asset://asset-20260710150403-hx4hf"},
        "role": "reference_image"
      }
    ],
    "ratio": "16:9",
    "resolution": "1080p",
    "duration": 5,
    "generate_audio": true
  }'
```

Phản hồi tạo trả về `id` của tác vụ. Thực hiện polling
`GET /api/v3/contents/generations/tasks/{task_id}` như mô tả trên trang mô hình đã chọn.

### Chọn mục content và vai trò {#choose-the-content-item-and-role}

| Loại Asset | `content[].type` | Trường URL | Vai trò được hỗ trợ | Dùng cho |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | Bắt đầu video từ đúng khung hình này |
| Image | `image_url` | `image_url.url` | `last_frame` | Kết thúc ở khung hình này; bao gồm `first_frame` trong cùng yêu cầu |
| Image | `image_url` | `image_url.url` | `reference_image` | Giữ nguyên chủ thể, sản phẩm, bố cục, trang phục hoặc phong cách hình ảnh |
| Video | `video_url` | `video_url.url` | `reference_video` | Theo chuyển động, thời gian, cách quay hoặc nhịp dựng |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | Theo giọng nói, hội thoại, âm nhạc hoặc thiết kế âm thanh |

Audio không thể là đầu vào duy nhất. Hãy kết hợp Asset `reference_audio` với văn bản, hình ảnh hoặc video. Bất kỳ yêu cầu nào
có chứa `video_url` đều sử dụng mức giá video-to-video.

#### Ví dụ Asset Video {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### Ví dụ Asset Audio {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### URL trực tiếp hay tham chiếu `asset://`? {#direct-url-or-asset-reference}

| Đầu vào | Phù hợp nhất khi | Đánh đổi |
| --- | --- | --- |
| URL HTTP(S) công khai | Media đã được lưu trữ sẵn và chỉ dùng một lần | Cách nhanh nhất, nhưng URL phải vẫn truy cập được trong suốt quá trình gửi tác vụ và nhà cung cấp lấy dữ liệu |
| Tham chiếu `asset://` | Media được tái sử dụng thông qua giao thức Asset chính thức | Thêm bước đăng ký/trạng thái sẵn sàng, sau đó cung cấp tham chiếu bền vững cho các tác vụ Seedance về sau |

Về tham số yêu cầu, polling, trạng thái tác vụ và thanh toán, xem [hướng dẫn Seedance](#seedance-guide) ở trên.

## Tài nguyên chính thức của ByteDance {#official-bytedance-resources}
- [Tài liệu tạo video Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [API tạo tác vụ tạo contents](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [Hướng dẫn prompting Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)
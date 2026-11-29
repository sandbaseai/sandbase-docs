---
i18nSource: 03c8a99319e96858
title: Seedance Video (Volcengine Ark Protocol)
description: สร้างวิดีโอ Seedance 2.0 และ 2.5 ผ่านโปรโตคอลงาน Volcengine Ark Contents Generations รวมถึงอินพุต การโพล การคิดค่าบริการ และ Assets สื่อ
aside: false
outline: false
apiReference:
  title: Seedance Video
  operation: Video
  method: POST
  path: /api/v3/contents/generations/tasks
  description: ส่งงานวิดีโอ Seedance เมื่อส่งสำเร็จจะคืนค่า HTTP 200 และ SandBase task id
  groups:
    - title: เนื้อหาคำขอ
      fields:
        - name: model
          type: string
          required: true
          description: "ตัวระบุโมเดลที่รองรับ: bytedance/seedance/2.0-official หรือ bytedance/seedance/2.5-official"
        - name: content
          type: array
          required: true
          description: ข้อความที่พิมพ์และอินพุตสื่อเสริม รูปร่างของรายการจะถูกตรวจสอบโดยโมเดล
        - name: duration
          type: integer
          required: false
          description: ส่งต่อไปยังโมเดลโดยไม่เปลี่ยนแปลง มีการตรวจสอบตามโมเดล
        - name: resolution
          type: string
          required: false
          description: ส่งต่อไปยังโมเดลโดยไม่เปลี่ยนแปลง มีการตรวจสอบตามโมเดล
        - name: ratio
          type: string
          required: false
          description: ส่งต่อไปยังโมเดลโดยไม่เปลี่ยนแปลง มีการตรวจสอบตามโมเดล
        - name: generate_audio
          type: boolean
          required: false
          description: ส่งต่อไปยังโมเดลโดยไม่เปลี่ยนแปลง ขอเสียงที่สร้างขึ้นเมื่อรองรับ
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

## คู่มือ Seedance {#seedance-guide}

Seedance สร้างวิดีโอจากข้อความ เฟรมเริ่มต้นและเฟรมจบ และข้อมูลอ้างอิงแบบมัลติโหมด เช่น รูปภาพ วิดีโอ และ
เสียง ใช้ได้ตั้งแต่คลิป text-to-video แบบง่าย ไปจนถึงช็อตที่กำกับอย่างละเอียดซึ่งติดตามวัตถุภาพ การเคลื่อนกล้อง
และซาวด์แทร็ก

การสร้างเป็นแบบอะซิงโครนัส ส่งงาน แล้วโพลจนกว่าจะถึงสถานะปลายทาง

## การเลือกโมเดล {#choosing-a-model}

| `model` | เหมาะสำหรับ | ความละเอียดเอาต์พุต |
| --- | --- | --- |
| `bytedance/seedance/2.5-official` | การส่งมอบ 1080p และความละเอียดเอาต์พุตสูงสุดที่มี | 480p, 720p, 1080p |
| `bytedance/seedance/2.0-official` | การสร้างที่ต้นทุนต่ำกว่าเมื่อ 480p หรือ 720p เพียงพอ | 480p, 720p |

ทั้งสองโมเดลรับอินพุตมัลติโหมดแบบเดียวกัน และรองรับเวิร์กโฟลว์ text-to-video, image-to-video และการอ้างอิง
แบบมัลติโหมดในรูปแบบคำขอเดียว เลือก `2.0-official` เมื่อ 480p หรือ 720p ตรงกับความต้องการของคุณและต้องการ
ตัวเลือกที่ราคาต่ำกว่า เลือก `2.5-official` เมื่อคุณต้องการ 1080p

## เอกสารอ้างอิง API {#api-reference}

| Method | Path |
| --- | --- |
| `POST` | `/api/v3/contents/generations/tasks` |
| `GET` | `/api/v3/contents/generations/tasks/{task_id}` |

ไม่รองรับการแสดงรายการงาน และการยกเลิกหรือลบงาน เก็บ `id` ของงานที่ส่งคืนไว้เพื่อดึงผลลัพธ์

ยืนยันตัวตนทุกคำขอด้วย API key เดียวกันกับที่ใช้สร้างงาน:

```
Authorization: Bearer $SANDBASE_API_KEY
```

ค่า `model` ต้องตรงกับชื่อใดชื่อหนึ่งใน [การเลือกโมเดล](#choosing-a-model) การโพลเป็นวิธีที่รองรับในการ
รับผลลัพธ์; อย่าพึ่งพา `callback_url` สำหรับ endpoint นี้

## เริ่มต้นใช้งานอย่างรวดเร็ว {#quickstart}

ส่งงาน:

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

โพลงานด้วย id นั้นทุก 5 ถึง 10 วินาทีจนกว่า `status` จะเป็น `succeeded`, `failed`, `expired`, หรือ `cancelled`:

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

วิดีโอที่สร้างขึ้นจะพร้อมใช้งานที่ `content.video_url`

## เลือกเวิร์กโฟลว์อินพุต {#choose-an-input-workflow}

API รองรับเวิร์กโฟลว์อินพุตทั่วไปเจ็ดแบบ แต่ละรายการใน `content` มี `type`; การผสมกันของชนิดรายการและ
roles จะเป็นตัวเลือกเวิร์กโฟลว์:

| เป้าหมาย | การผสม `content` | ใช้เมื่อ |
| --- | --- | --- |
| Text to video | Text | ฉากสามารถอธิบายได้ทั้งหมดใน prompt |
| ทำให้เฟรมเปิดเคลื่อนไหว | Text (optional) + image with `first_frame` | เฟรมแรกต้องตรงกับรูปภาพที่ให้มา |
| เปลี่ยนผ่านระหว่างสองเฟรม | Text (optional) + `first_frame` + `last_frame` | ช็อตต้องมีจุดเริ่มต้นและจุดจบที่ควบคุมได้ |
| ติดตามข้อมูลอ้างอิงภาพ | Text (optional) + image with `reference_image` | ต้องให้ตัวแบบ ผลิตภัณฑ์ เครื่องแต่งกาย หรือสไตล์ภาพยังคงจดจำได้ |
| ติดตามการเคลื่อนไหวหรือภาษากล้อง | Text (optional) + video with `reference_video` | การเคลื่อนไหว จังหวะเวลา จังหวะการตัดต่อ หรือการเคลื่อนกล้องมาจากคลิปอ้างอิง |
| เพิ่มข้อมูลอ้างอิงเสียง | Text/image/video + audio with `reference_audio` | บทสนทนา เพลง เสียงพูด หรือการออกแบบเสียงควรเป็นตัวกำกับผลลัพธ์ |
| กำกับแบบมัลติโหมดเต็มรูปแบบ | Text + image + video + audio references | สินทรัพย์ต่าง ๆ ควบคุมรูปลักษณ์ การเคลื่อนไหว และเสียงในช็อตเดียว |

เสียงไม่สามารถใช้เดี่ยว ๆ ได้ ทุกคำขอที่มีรายการเสียงต้องมีอย่างน้อยหนึ่งรายการของ text, image, หรือ video
ด้วย

### รูปแบบของรายการ content {#content-item-shapes}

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

`role` บอกว่าโมเดลควรใช้สินทรัพย์อย่างไร:

| สินทรัพย์ | `role` | ผลลัพธ์ |
| --- | --- | --- |
| Image | `first_frame` | ใช้ภาพเป็นเฟรมเปิด |
| Image | `last_frame` | ใช้ภาพเป็นเฟรมปิด; ให้ใส่ `first_frame` ในคำขอเดียวกัน |
| Image | `reference_image` | อ้างอิงตัวแบบ องค์ประกอบภาพ ผลิตภัณฑ์ เครื่องแต่งกาย หรือสไตล์ภาพ |
| Video | `reference_video` | อ้างอิงการเคลื่อนไหว งานกล้อง จังหวะเวลา หรือจังหวะการตัดต่อ |
| Audio | `reference_audio` | อ้างอิงเสียงพูด บทสนทนา เพลง หรือการออกแบบเสียง |

รายการ Image ยอมรับได้ทั้ง URL สาธารณะหรือค่า inline `data:image/...;base64,...` ส่วนการอ้างอิง Video และ audio ควร
ใช้ URL สาธารณะที่โมเดลสามารถดาวน์โหลดได้

การใส่รายการ `video_url` ใด ๆ จะทำให้คำขออยู่ในโหมด video-to-video ซึ่งเปลี่ยนอัตรา token ดู
[Billing](#billing)

## สูตรสำเร็จที่ใช้บ่อย {#common-recipes}

ตัวอย่างด้านล่างแสดง body ของคำขอ ส่งตัวอย่างใดก็ได้ไปยัง endpoint สำหรับสร้างงานที่แสดงใน [เริ่มต้นใช้งานอย่างรวดเร็ว](#quickstart)

### ทำให้เฟรมแรกเคลื่อนไหว {#animate-a-first-frame}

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

### สร้างการเปลี่ยนผ่านจากเฟรมแรกไปเฟรมสุดท้าย {#create-a-first-to-last-frame-transition}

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

### กำกับช็อตด้วยข้อมูลอ้างอิงภาพ วิดีโอ และเสียง {#direct-a-shot-with-image-video-and-audio-references}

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

ใช้ prompt เพื่อมอบหมายงานที่ชัดเจนให้กับแต่ละข้อมูลอ้างอิง: เช่น “คงรูปลักษณ์ของผลิตภัณฑ์จากภาพ ใช้
การเคลื่อนกล้องจากวิดีโอ และทำตามจังหวะของเสียง” วิธีนี้เชื่อถือได้มากกว่าการขอให้สินทรัพย์ทุกชิ้นควบคุมผลลัพธ์
ทั้งหมด

## การเขียน prompt ที่มีประสิทธิภาพ {#writing-an-effective-prompt}

prompt ที่ใช้งานได้จริงมักเรียงตามลำดับนี้:

1. **Subject** — ใครหรืออะไรปรากฏในช็อต
2. **Action** — อะไรเปลี่ยนแปลงหรือเคลื่อนไหว
3. **Scene** — สถานที่ ช่วงเวลาของวัน สภาพอากาศ และรายละเอียดรอบข้าง
4. **Visual style** — cinematic, documentary, product commercial, animation และอื่น ๆ
5. **Camera** — การจัดเฟรม ความรู้สึกของเลนส์ การเคลื่อนกล้อง และการตัดต่อ
6. **Sound** — บทสนทนา บรรยากาศ เพลง หรือเอฟเฟกต์เมื่อเปิดใช้งาน `generate_audio`

ระบุให้ชัดเจนว่าสิ่งใดต้องคงที่ ตัวอย่างเช่น: “ป้ายผลิตภัณฑ์ต้องอ่านได้ชัด กล้องดันเข้าอย่างช้า ๆ หนึ่งครั้ง ไม่มีการตัดฉาก เสียงห้องเป็นธรรมชาติ” เมื่อมีข้อมูลอ้างอิงหลายรายการ ให้บรรยายว่าคุณภาพด้านภาพหรือการเคลื่อนไหวแบบใดควรนำมาจากแต่ละรายการ
## ตัวเลือกเอาต์พุต {#output-options}

| พารามิเตอร์ | ประเภท | ค่าเริ่มต้น | ค่า |
| --- | --- | --- | --- |
| `resolution` | string | `720p` | `480p`, `720p`, `1080p`. `2.0-official` ไม่รองรับ `1080p` |
| `ratio` | string | `adaptive` | `16:9`, `9:16`, `4:3`, `3:4`, `1:1`, `21:9`, `adaptive`. `adaptive` จะเลือกรูปแบบอัตราส่วนจากอินพุตและพรอมต์ |
| `duration` | integer | `5` | 4 ถึง 15 วินาที หรือ `-1` เพื่อให้โมเดลเลือกภายในช่วงที่รองรับ |
| `generate_audio` | boolean | `true` | สร้างเสียงพูด เอฟเฟกต์เสียง และเพลงประกอบที่ซิงโครไนซ์กัน |
| `seed` | integer | `-1` | `-1` ถึง `2^32-1`. พรอมต์และ seed เดียวกันจะให้ผลลัพธ์ที่คล้ายกัน แต่ไม่เหมือนกัน |
| `watermark` | boolean | `false` | เพิ่มลายน้ำที่สร้างโดย AI ที่มุมล่างขวา |
| `tools` | array | `[]` | `[{"type": "web_search"}]` เปิดใช้งานการค้นหาเว็บระหว่างวางแผนช็อต |

### การควบคุมงาน {#task-control}

| พารามิเตอร์ | ประเภท | ค่าเริ่มต้น | หมายเหตุ |
| --- | --- | --- | --- |
| `execution_expires_after` | integer | `172800` | เวลาหมดอายุของงานเป็นวินาที ตั้งแต่ 3600 ถึง 259200 งานที่เกินเวลานี้จะกลายเป็น `expired` |
| `service_tier` | string | `default` | โมเดลเหล่านี้ไม่รองรับ `flex` |
| `safety_identifier` | string | — | ตัวระบุผู้ใช้ปลายทางแบบไม่เปิดเผยข้อมูล ได้ไม่เกิน 64 อักขระ ส่งเป็นแฮช ไม่ใช่ข้อมูลส่วนบุคคลดิบ |

### ขนาดเฟรม {#frame-size}

`resolution` และ `ratio` ร่วมกันกำหนดขนาดพิกเซล:

| ความละเอียด | 16:9 | 9:16 | 4:3 | 3:4 | 1:1 | 21:9 |
| --- | --- | --- | --- | --- | --- | --- |
| 480p | 864×496 | 496×864 | 752×560 | 560×752 | 640×640 | 992×432 |
| 720p | 1280×720 | 720×1280 | 1112×834 | 834×1112 | 960×960 | 1470×630 |
| 1080p | 1920×1080 | 1080×1920 | 1664×1248 | 1248×1664 | 1440×1440 | 2206×946 |

## สถานะงาน {#task-status}

| `status` | ความหมาย | สิ่งที่ต้องทำ |
| --- | --- | --- |
| `queued` | ได้รับแล้ว กำลังรอเริ่มต้น | โพลทุก 5 ถึง 10 วินาทีต่อไป |
| `running` | กำลังสร้าง | โพลต่อไป |
| `succeeded` | เสร็จสิ้น | ดาวน์โหลด `content.video_url` |
| `failed` | ถูกปฏิเสธโดยการตรวจสอบเนื้อหา หรือโมเดลเกิดข้อผิดพลาด | อ่าน `error.message`. ปรับพรอมต์ก่อนลองใหม่ |
| `expired` | ทำงานเกิน `execution_expires_after` | ส่งอีกครั้ง |
| `cancelled` | สิ้นสุดก่อนเริ่มสร้าง | ส่งอีกครั้ง |

### ฟิลด์ของงาน {#task-fields}

| ฟิลด์ | ประเภท | หมายเหตุ |
| --- | --- | --- |
| `id` | string | รหัสงานที่ส่งคืนตอน submit |
| `model` | string | ค่า `model` ที่คุณส่งไป |
| `status` | string | ดูด้านบน |
| `created_at` | integer | Unix seconds |
| `updated_at` | integer | Unix seconds. เท่ากับ `created_at` จนกว่างานจะเสร็จ |
| `content` | object | ว่างเปล่าจนกว่างานจะสำเร็จ มี `video_url` ที่สร้างขึ้น |
| `usage` | object | จำนวนโทเค็น ดู [Billing](#billing) |
| `error` | object | มีเมื่อ `failed` และ `expired`. มี `code` และ `message` |

### โฟลว์ Python แบบสมบูรณ์ {#complete-python-flow}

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

## การเรียกเก็บเงิน {#billing}

โมเดลเหล่านี้คิดค่าบริการตาม `usage.completion_tokens` ซึ่งงานจะรายงานเมื่อเสร็จสิ้น อัตราโทเค็นขึ้นอยู่กับสอง
มิติ:

- **อินพุตมีวิดีโอหรือไม่** คำขอแบบวิดีโอไปวิดีโอ ซึ่งหมายถึง `content` รายการใดก็ตามที่มีชนิด `video_url` จะคิด
  อัตราต่ำกว่าข้อความไปวิดีโอ
- **ความละเอียดของเอาต์พุต** สำหรับ `2.5-official` 1080p คิดสูงกว่า 480p และ 720p อัตราของ `2.0-official` ไม่เปลี่ยน
  ตามความละเอียด

`usage` รายงาน `completion_tokens` และ `total_tokens` ซึ่งปัจจุบันมีค่าเท่ากัน ขณะงานกำลังทำงานจะยังว่างอยู่
ดู[ประวัติบัญชี](/api-reference/account/history) ของคุณสำหรับค่าบริการจริง และดู
[คู่มือราคา](/guides/billing) สำหรับอัตราปัจจุบัน

## ข้อผิดพลาด {#errors}

คำขอที่ไม่ถูกต้องจะส่งข้อผิดพลาดทันที ข้อผิดพลาดระหว่างการสร้างจะปรากฏในงานหลังจากโพล ทั้งสองใช้
ออบเจ็กต์ `error` ที่มี `code` ซึ่งอ่านได้โดยเครื่อง และ `message` ซึ่งอ่านได้โดยมนุษย์:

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

ขั้นตอนการกู้คืนที่พบบ่อย:

| ผลลัพธ์ | สิ่งที่ควรลอง |
| --- | --- |
| `400 InvalidParameter` | ตรวจสอบชื่อโมเดล เนื้อหาที่จำเป็น roles, resolution, duration และ URL ของ asset |
| สถานะงาน `failed` พร้อมข้อผิดพลาดจากการตรวจสอบเนื้อหา | เขียนพรอมต์ใหม่หรือแทนที่ asset อ้างอิงที่ถูกระบุธงก่อนส่งอีกครั้ง |
| สถานะงาน `expired` | ส่งงานใหม่; พิจารณาใช้ `execution_expires_after` ที่นานขึ้นสำหรับความละเอียดสูงหรือคลิปยาว |
| `429 RateLimitExceeded` | องค์กรของคุณถึงขีดจำกัดการทำงานพร้อมกันของวิดีโอหรือขีดจำกัดต่อนาทีแล้ว; ดู[ขีดจำกัดการทำงานพร้อมกัน](/guides/concurrency-limits). รอให้งานที่กำลังทำงานเสร็จ หรือลองใหม่ด้วย exponential backoff |
| `503 ServiceUnavailable` | ลองส่งคำขอเดิมอีกครั้งหลังจากหน่วงเวลาไม่นาน |
## ใช้ Asset สื่อที่ลงทะเบียนแล้ว {#use-registered-media-assets}

SandBase เปิดใช้งานโปรโตคอล Asset ที่เข้ากันได้กับทางการที่ `/v1/assets` คำขอ Asset และการอ้างอิง `asset://`
ที่ส่งกลับมาจะเป็นไปตามโปรโตคอลทางการ และการอ้างอิงจะถูกส่งต่อโดยไม่เปลี่ยนแปลงในคำขอ ByteDance Contents
Generations แบบเนทีฟ ทั้ง `bytedance/seedance/2.5-official` และ `bytedance/seedance/2.0-official` ยอมรับการอ้างอิงนั้น
ในตำแหน่งที่ปกติจะยอมรับ URL แบบ public HTTP(S)

เวิร์กโฟลว์ทั้งหมดคือ:

1. ลงทะเบียน URL สื่อที่เข้าถึงได้ด้วย `POST /v1/assets`
2. Query `GET /v1/assets/{external_id}` จนกว่าผู้ให้บริการจะรายงานว่า Asset ใช้งานได้
3. ใส่ `asset_url` ที่ส่งกลับมาในรายการ `content` ของ Seedance และส่งงานสร้าง

### การทำงานของ Asset ที่เข้ากันได้กับทางการ {#official-compatible-asset-operations}

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/v1/assets` | ลงทะเบียน URL สื่อที่เข้าถึงได้และรับการอ้างอิง `asset://` ที่เข้ากันได้กับทางการ |
| `GET` | `/v1/assets/{external_id}` | อ่านสถานะจากผู้ให้บริการและรับ URL ตัวอย่าง/ดาวน์โหลดปัจจุบัน |

API สาธารณะในตอนนี้เปิดให้ใช้เฉพาะการลงทะเบียนและการค้นหา Asset เท่านั้น การจัดกลุ่ม Asset, การแสดงรายการ, การเปลี่ยนชื่อ, การอัปเดต และการลบ
ไม่ใช่การทำงานสาธารณะ Asset เป็นขององค์กรที่เชื่อมโยงกับ API key

### ขั้นตอนที่ 1: ลงทะเบียน Asset {#step-1-register-the-asset}

ส่ง URL ที่เข้าถึงได้ไปที่ `POST /v1/assets` `asset_type` แยกตัวพิมพ์เล็ก-ใหญ่ และต้องเป็น `Image`, `Video`, หรือ `Audio`:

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

บันทึก `asset_url` จากการตอบกลับ:

```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "asset_url": "asset://asset-20260710150403-hx4hf",
  "asset_type": "Image",
  "name": "Product reference",
  "created_at": "2026-07-10T15:04:03Z"
}
```

ค่าหลัง `asset://` คือ `external_id` ที่ใช้โดยการทำงานค้นหาแบบเข้ากันได้กับทางการ

### ขั้นตอนที่ 2: ตรวจสอบความพร้อม {#step-2-check-readiness}

Query Asset ด้วย `external_id` โดยไม่ต้องมีคำนำหน้า `asset://`:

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

ให้ถือว่า `status` เป็นค่าจากผู้ให้บริการแบบเปิด ไม่ใช่ enum ที่มีครบทุกค่า รอจนกว่าผู้ให้บริการจะรายงานสถานะที่ใช้งานได้ก่อนส่งงานสร้าง; ค่าพร้อมใช้งานที่พบบ่อยคือ `Active` `download_url` ถูกจัดการโดยผู้ให้บริการและ
อาจว่างได้ระหว่างกำลังประมวลผล Query Asset อีกครั้งเมื่อคุณต้องการ URL ตัวอย่างปัจจุบัน ใช้ `asset_url` แบบถาวรในคำขอ Seedance ต่อไป
แทนที่จะคัดลอก `download_url`

### ขั้นตอนที่ 3: สร้างด้วย Asset {#step-3-generate-with-the-asset}

ใส่ `asset_url` ในฟิลด์ URL ที่ตรงกับประเภทสื่อ ตัวอย่างนี้ใช้ภาพที่ลงทะเบียนไว้เป็นข้อมูลอ้างอิงด้านภาพ:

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

การตอบกลับจากการสร้างจะส่งคืน task `id` ให้ poll
`GET /api/v3/contents/generations/tasks/{task_id}` ตามที่อธิบายไว้ในหน้าของโมเดลที่เลือก

### เลือกรายการ content และ role {#choose-the-content-item-and-role}

| Asset type | `content[].type` | URL field | Supported role | Use it for |
| --- | --- | --- | --- | --- |
| Image | `image_url` | `image_url.url` | `first_frame` | เริ่มวิดีโอจากเฟรมนี้แบบตรงตัว |
| Image | `image_url` | `image_url.url` | `last_frame` | จบที่เฟรมนี้; ให้ใส่ `first_frame` ในคำขอเดียวกัน |
| Image | `image_url` | `image_url.url` | `reference_image` | รักษาตัวแบบ, สินค้า, องค์ประกอบภาพ, เครื่องแต่งกาย, หรือสไตล์ภาพ |
| Video | `video_url` | `video_url.url` | `reference_video` | ทำตามการเคลื่อนไหว, จังหวะเวลา, การทำงานกล้อง, หรือจังหวะการตัดต่อ |
| Audio | `audio_url` | `audio_url.url` | `reference_audio` | ทำตามเสียงพูด, บทสนทนา, ดนตรี, หรือการออกแบบเสียง |

Audio ไม่สามารถเป็นอินพุตเพียงอย่างเดียวได้ ให้รวม Asset `reference_audio` กับข้อความ, ภาพ, หรือวิดีโอ คำขอใดก็ตามที่
มี `video_url` จะใช้เรตการคิดค่าบริการแบบ video-to-video

#### ตัวอย่าง Asset วิดีโอ {#video-asset-example}

```json
{
  "type": "video_url",
  "video_url": {"url": "asset://asset-20260710150403-video1"},
  "role": "reference_video"
}
```

#### ตัวอย่าง Asset เสียง {#audio-asset-example}

```json
{
  "type": "audio_url",
  "audio_url": {"url": "asset://asset-20260710150403-audio1"},
  "role": "reference_audio"
}
```

### URL โดยตรงหรือการอ้างอิง `asset://`? {#direct-url-or-asset-reference}

| Input | Best when | Trade-off |
| --- | --- | --- |
| Public HTTP(S) URL | สื่อถูกโฮสต์ไว้แล้วและใช้เพียงครั้งเดียว | เส้นทางที่เร็วที่สุด แต่ URL ต้องยังเข้าถึงได้ตลอดทั้งช่วงส่ง task และการดึงข้อมูลจากผู้ให้บริการ |
| `asset://` reference | สื่อนำกลับมาใช้ผ่านโปรโตคอล Asset ทางการ | เพิ่มขั้นตอนการลงทะเบียน/ตรวจสอบความพร้อม จากนั้นจะได้การอ้างอิงแบบถาวรสำหรับงาน Seedance ในภายหลัง |

สำหรับพารามิเตอร์คำขอ, การ poll, สถานะ task, และการคิดค่าบริการ ดู [คู่มือ Seedance](#seedance-guide) ด้านบน

## แหล่งข้อมูลทางการของ ByteDance {#official-bytedance-resources}
- [เอกสารการสร้างวิดีโอ Seedance](https://www.volcengine.com/docs/82379/1520758?lang=en)
- [Create contents generation task API](https://api.volcengine.com/api-explorer/?action=CreateContentsGenerationsTasks&groupName=%E8%A7%86%E9%A2%91%E7%94%9F%E6%88%90API&serviceCode=ark&version=2024-01-01)
- [คู่มือการเขียน prompt สำหรับ Seedance 2.0](https://www.volcengine.com/docs/82379/2222480?lang=en)
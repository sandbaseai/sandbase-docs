---
i18nSource: 71b2b38016497f33
title: ข้อผิดพลาดของ API
description: จัดการข้อผิดพลาดของ SandBase API ตามสถานะ HTTP, กลุ่มของ endpoint, รูปแบบการตอบกลับที่ระบุไว้ในเอกสาร และความปลอดภัยในการลองใหม่
---

# ข้อผิดพลาดของ API {#api-errors}

SandBase ใช้รหัสสถานะ HTTP มาตรฐาน แต่ไม่ได้เปิดเผยรูปแบบเนื้อหาข้อผิดพลาดแบบสากลเพียงแบบเดียว ให้พิจารณาจากสถานะ HTTP ก่อน แล้วจึงแยกวิเคราะห์ schema ของการตอบกลับที่เอกสารกำหนดสำหรับ endpoint ที่คุณเรียก อย่าบังคับให้ทุกข้อผิดพลาดต้องมี `code`, `param`, `message`, หรือ `request_id`

## รูปแบบการตอบกลับ {#response-shapes}

middleware หลักและ endpoint `/v1/*` หลายรายการส่งคืนข้อผิดพลาดแบบแบน:

```json
{"error":"organization rate limit exceeded"}
```

ทรัพยากรของแพลตฟอร์ม Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) ส่งคืนอ็อบเจ็กต์สไตล์ OpenAI ที่มี `code` คงที่ ดู [ข้อผิดพลาดของแพลตฟอร์ม Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Events API ของ webhook (`/events/webhooks*`) ส่งคืน `{"code":<http status>,"message":"..."}` ดู [Webhooks](/api-reference/webhooks#authentication-and-errors)

endpoint ที่เข้ากันได้กับ OpenAI จะคง envelope ที่เข้ากันได้กับ OpenAI ไว้ `POST /v1/messages` จะคง envelope ที่เข้ากันได้กับ Anthropic ไว้:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

ใช้ [OpenAPI specification](/openapi.yaml) สำหรับรหัสสถานะและ schema ที่แน่นอนของ operation สาธารณะ

## การจัดการสถานะ HTTP {#http-status-handling}

| สถานะ | ความหมายทั่วไป | การดำเนินการของไคลเอนต์ |
|---|---|---|
| `400` | อินพุตไม่ถูกต้องหรือพารามิเตอร์ที่ไม่รองรับ | แก้ไขคำขอโดยใช้ endpoint และ schema ของโมเดลที่เลือก |
| `401` | ข้อมูลรับรองหายไป ไม่ถูกต้อง ถูกเพิกถอน หรือหมดอายุ | เปลี่ยนหรือหมุนเวียนข้อมูลรับรองใหม่; อย่าลองซ้ำโดยไม่เปลี่ยนแปลง |
| `402` | ไม่สามารถจัดสรรเงินให้คำขอได้ หรือถึงขีดจำกัดการใช้จ่ายแล้ว | แก้ไขยอดคงเหลือหรือขีดจำกัดของคีย์ก่อนลองใหม่ |
| `403` | ข้อมูลรับรองไม่มีสิทธิ์ หรือ endpoint ที่เข้ากันได้แมปความล้มเหลวด้านการใช้จ่ายเป็น 403 | ตรวจสอบ envelope เฉพาะของ endpoint และใช้คีย์ที่ได้รับอนุญาต |
| `404` | โมเดลหรือทรัพยากรไม่พร้อมใช้งานสำหรับผู้เรียก | ตรวจสอบ model ID หรือ resource ID ปัจจุบัน |
| `409` | ความขัดแย้งของสถานะทรัพยากร | อ่านสถานะล่าสุดก่อนตัดสินใจว่าการลองใหม่ปลอดภัยหรือไม่ |
| `422` | อินพุตของทรัพยากรไม่ถูกต้องในเชิงความหมาย | แก้ไขค่าฟิลด์ตามที่เอกสารกำหนด |
| `429` | ขีดจำกัดคำขอต่อนาทีขององค์กรหรือขีดจำกัด concurrency | ลองใหม่ด้วย backoff แบบมีขอบเขตและ jitter เมื่อ operation ปลอดภัยที่จะทำซ้ำ |
| `500`, `502`, `503`, `504` | SandBase หรือ upstream ล้มเหลว | ลองใหม่เฉพาะเมื่อ operation ปลอดภัยที่จะทำซ้ำ |

ไม่ใช่ทุก endpoint ที่จะระบุทุกสถานะในตารางนี้ OpenAPI response map ของ operation เป็นแหล่งอ้างอิงที่มีอำนาจสูงสุด

## ข้อผิดพลาดด้านการยืนยันตัวตน {#authentication-errors}

ข้อความการยืนยันตัวตนที่มีการระบุไว้ ได้แก่:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

คีย์ที่มีขอบเขตซึ่งถูกใช้เกินขอบเขตจะส่งคืน `403` พร้อม body ซ้อนแทน: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}` ทรัพยากรของแพลตฟอร์ม Agents จะส่งคืน `code` เดียวกันใน envelope ของตนเอง

ใช้ `Authorization: Bearer $SANDBASE_API_KEY` สำหรับ endpoint มาตรฐาน `POST /v1/messages` ยังรองรับ `x-api-key` ด้วย; endpoint ของ Google ที่เข้ากันได้ตามโปรโตคอลจะระบุ header คีย์ที่รองรับของตนเอง

คีย์ที่ถูกเพิกถอนไม่สามารถเปิดใช้งานใหม่ได้ สร้างคีย์ทดแทน อัปเดตแอปพลิเคชันที่ใช้งานคีย์นั้น ตรวจสอบให้แน่ใจว่าใช้งานได้ แล้วจึงลบการอ้างอิงที่เหลือทั้งหมดไปยังคีย์เดิม

## ขีดจำกัดอัตรา {#rate-limits}

`organization rate limit exceeded` (`429`) หมายความว่าองค์กรของคุณถึงขีดจำกัดคำขอ LLM ต่อนาทีแล้ว ซึ่ง API key ทั้งหมดขององค์กรใช้ร่วมกัน ค่าเริ่มต้นขึ้นอยู่กับระดับบัญชีของคุณ; หาก SandBase ตั้งค่าขีดจำกัดไว้สำหรับองค์กรของคุณ ค่านั้นจะมาแทนที่ ค่าเริ่มต้น คำขอรูปภาพและคำขอโมเดลฟรี (`:free`) มีขีดจำกัดต่อนาทีของตนเอง; ข้อความ `429` ของพวกมันจะเริ่มต้นด้วย `Image rate limit reached` หรือ `Free model rate limit reached` และระบุชื่อขีดจำกัดกับการเติมเงินที่ทำให้ขีดจำกัดสูงขึ้น endpoint ที่เข้ากันได้ตามโปรโตคอลจะส่งคืนข้อผิดพลาดเหล่านี้ใน envelope ของตนเอง ดู [Rate limits](/guides/rate-limiting#default-limits-by-account-level) สำหรับตัวเลข

หากการตอบกลับมี `Retry-After` ให้ปฏิบัติตาม มิฉะนั้นให้ใช้ exponential backoff แบบมีขอบเขตพร้อม jitter ดู [Rate limits](/guides/rate-limiting) สำหรับรูปแบบการทำให้คำขอราบรื่น

การส่งงานมีการตรวจสอบเพิ่มเติมอีกสองอย่าง `organization concurrency limit exceeded` (`429`) หมายความว่าองค์กรของคุณมีงานที่กำลังดำเนินการอยู่แล้วมากเท่ากับที่ระดับบัญชีอนุญาต; จะหายไปเมื่องานที่กำลังรันเสร็จสิ้น ที่ Bronze และ Silver จะใช้กับทุกประเภทโมเดลบน `POST /v1/run` และ `/v1/api/*` และกับการส่งวิดีโอบน endpoint อื่น ๆ ที่ Gold และ Platinum จะนับเฉพาะงานวิดีโอ `insufficient credit for estimated video cost` (`402`) หมายความว่าต้นทุนโดยประมาณมากกว่ายอดคงเหลือบวกวงเงินเครดิตของคุณ; เติมเงินก่อนลองใหม่ ดู [Concurrency limits](/guides/concurrency-limits)

## ความปลอดภัยในการลองใหม่ {#retry-safety}

ใช้ลำดับการตัดสินใจนี้:

1. พิจารณาว่า operation ได้ก่อให้เกิดผลที่มองเห็นจากภายนอกแล้วหรือไม่
2. อย่าลองใหม่คำขอ `400`, `401`, `402`, `403`, `404`, หรือ `422` ที่ไม่เปลี่ยนแปลง
3. สำหรับ `409` ให้อ่านสถานะปัจจุบันของทรัพยากรก่อนลองใหม่
4. ลองใหม่ `429` และการตอบกลับ `5xx` ชั่วคราวเพียงจำนวนครั้งเล็กน้อยและมีขอบเขต
5. ก่อนทำซ้ำคำขอ create, trigger, upload, หรือ external-action ให้ยืนยันว่า operation เป็น idempotent หรือแอปพลิเคชันของคุณสามารถจัดการความซ้ำซ้อนได้

ค่าหน่วงเวลาที่เหมาะสมคือ:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## ข้อผิดพลาดของแพลตฟอร์ม Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, และ Secrets จะส่งคืน envelope เดียว สำหรับรหัสส่วนใหญ่ `message` เป็นประโยคคงที่ที่ปลอดภัย; `invalid_request` อาจมีคำอธิบายสั้น ๆ เช่น รูปร่างของอินพุตหรือ option ใดที่ไม่รองรับ ให้แยกตาม `code` ไม่ใช่ตาม `message`

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` คือ `authentication_error` สำหรับ 401, `server_error` สำหรับ 5xx, และ `invalid_request_error` ในกรณีอื่น

| HTTP | `code` | ความหมาย | สิ่งที่ต้องทำ |
|---|---|---|---|
| 400 | `invalid_request` | ฟิลด์มีรูปแบบไม่ถูกต้องหรือไม่รู้จัก, การตรวจสอบความถูกต้องล้มเหลว, หรือ option ที่ไม่รองรับ | แก้ไขคำขอ; อย่าลองใหม่โดยไม่เปลี่ยนแปลง |
| 400 | `skill_not_found` | ไม่พบ Skill หรือเวอร์ชันที่อ้างอิง | แก้ไข `skills` ของ Agent |
| 401 | `unauthorized` | ขาด header ของ API key, ไม่ถูกต้อง, หรือขัดแย้งกัน | ตรวจสอบ `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | ใช้จ่ายเกินขีดจำกัดของ key หรือยอดคงเหลือขององค์กรหมดแล้ว | เติมเครดิตหรือเพิ่มขีดจำกัด |
| 403 | `insufficient_scope` | key มีขอบเขตจำกัดและไม่สามารถใช้ทรัพยากรของ Agents ได้ | ใช้ key มาตรฐานที่สร้างจาก Console |
| 403 | `org_disabled` | องค์กรไม่ได้รับอนุญาตให้รัน Agents | ติดต่อฝ่ายสนับสนุน |
| 404 | `not_found` | ทรัพยากรไม่มีอยู่ในองค์กรของคุณ | ตรวจสอบ ID |
| 409 | `conflict` | `row_version` ล้าสมัย, สถานะที่ไม่อนุญาตให้เปลี่ยนแปลง, หรือ `Idempotency-Key` ถูกใช้ซ้ำกับ body ที่ต่างกัน | อ่านทรัพยากรอีกครั้ง แล้วค่อยตัดสินใจ |
| 409 | `session_input_pending` | อินพุตก่อนหน้ายังถูกส่งอยู่ | รอ; อย่าส่งซ้ำด้วย key ใหม่ |
| 409 | `session_input_expired` | การรับอินพุตหมดอายุแล้ว | ตรวจสอบประวัติก่อนส่งอีกครั้ง |
| 409 | `session_environment_unavailable` | สภาพแวดล้อมสำหรับการประมวลผลไม่พร้อมใช้งาน | รอหรือสร้าง Session ใหม่ |
| 413 | `request_too_large` | body ของคำขอ หรือการกำหนดค่า Session ที่ถูกตรึงจาก body นั้น มีขนาดเกินขีดจำกัด | ส่ง body ที่เล็กลง; อย่าลองใหม่โดยไม่เปลี่ยนแปลง |
| 429 | `quota_exceeded` | โควตาของ Agents เกินแล้ว | ลองใหม่ภายหลัง |
| 502 | `executor_rejected`, `executor_contract_error` | ชั้นการประมวลผลปฏิเสธคำขอหรือตอบกลับอย่างไม่คาดคิด | ตรวจสอบการกำหนดค่า Agent แล้วลองใหม่ |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | dependency ไม่พร้อมใช้งานชั่วคราว | ลองใหม่ด้วย backoff และ `Idempotency-Key` เดิม |

`skill_runtime_incompatible` อาจปรากฏได้เช่นกัน; จะถูกส่งคืนเป็น 503 พร้อมข้อความ `internal error`

## ความล้มเหลวของการสตรีม {#streaming-failures}

หลังจากสตรีมเริ่มต้นขึ้น ข้อผิดพลาดอาจมาถึงในรูปแบบสตรีมของโปรโตคอลนั้นแทนที่จะเป็น HTTP response ใหม่ ให้ถือว่าสตรีมไม่สมบูรณ์ เก็บผลลัพธ์บางส่วนที่แอปพลิเคชันของคุณต้องใช้ไว้ และลองใหม่เฉพาะเมื่อการสร้างคำขอใหม่อย่างปลอดภัยเท่านั้น อย่าคิดว่าผู้ให้บริการทุกเจ้าจะส่ง terminal event หรือ finish reason แบบเดียวกัน

## การดีบักเชิงปฏิบัติการ {#operational-debugging}

บันทึก endpoint, HTTP status, model หรือ resource ID ที่เลือก, timestamp, และ safe request identifier ใด ๆ ที่เซิร์ฟเวอร์ส่งกลับมา อย่าบันทึก authorization headers, API keys, ค่า credential, หรือเนื้อหา prompt ที่มีความละเอียดอ่อน

ใช้ [Developer → Activities](https://www.sandbase.ai/console/activities) เพื่อตรวจสอบประวัติคำขอขององค์กร เมื่อรายงานความล้มเหลวที่เกิดซ้ำ ให้รวม metadata ของคำขอที่ถูกทำให้ไม่ระบุตัวตนแล้ว และคำขอที่เล็กที่สุดที่ทำให้เกิดปัญหาได้

## ดูเพิ่มเติม {#see-also}

- [การยืนยันตัวตน](/api-reference/authentication)
- [ข้อผิดพลาดและการลองใหม่](/guides/error-handling)
- [ขีดจำกัดอัตรา](/guides/rate-limiting)
- [คู่มือข้อผิดพลาดที่อ่านได้โดย AI](/for-agents/errors)
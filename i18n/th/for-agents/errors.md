---
i18nSource: 5a1c3cd4c6fe37bc
title: คู่มือข้อผิดพลาดที่อ่านโดย AI
description: จัดการข้อผิดพลาดของ SandBase API ตามกลุ่ม endpoint, สถานะ HTTP, ความปลอดภัยในการลองใหม่ และรูปแบบการตอบกลับที่ระบุไว้
---

# การจัดการข้อผิดพลาดสำหรับไคลเอนต์ AI {#error-handling-for-ai-clients}

SandBase ไม่ได้เปิดเผยสคีมาข้อผิดพลาดแบบสากลเพียงแบบเดียว ให้แยกตามสถานะ HTTP ก่อน แล้วจึงแยกวิเคราะห์รูปแบบการตอบกลับ
ที่ระบุไว้สำหรับตระกูลของ endpoint นั้น ๆ อย่าคิดว่าทุกการตอบกลับจะมี `code`, `param`, `request_id` หรือ
สตริงข้อความเฉพาะเจาะจง

## รูปแบบการตอบกลับสาธารณะ {#public-response-shapes}

มิดเดิลแวร์ `/v1/*` หลักและ endpoint ของโมเดลหรือทรัพยากรหลายรายการจะส่งคืนข้อผิดพลาดแบบแบน:

```json
{"error":"organization rate limit exceeded"}
```

ทรัพยากรแพลตฟอร์ม Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) จะส่งคืนอ็อบเจ็กต์สไตล์ OpenAI ที่มี `code` คงที่ ดู [ข้อผิดพลาดของแพลตฟอร์ม Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

เกตเวย์ที่รองรับ OpenAI จะคงซองข้อมูลที่เข้ากันได้กับ OpenAI ไว้ `POST /v1/messages` จะคงซองข้อมูล
ที่เข้ากันได้กับ Anthropic ไว้:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## การจัดการสถานะ HTTP {#http-status-handling}

| Status | ความหมาย | การดำเนินการของไคลเอนต์ |
|---|---|---|
| `400` | อินพุตไม่ถูกต้องหรือพารามิเตอร์ไม่รองรับ | แก้ไขคำขอโดยใช้ endpoint และสคีมาของโมเดลที่เลือก |
| `401` | ขาดข้อมูลรับรอง, ไม่ถูกต้อง, ถูกเพิกถอน, หรือหมดอายุ | เปลี่ยนหรือหมุนเวียนข้อมูลรับรอง; อย่าลองใหม่โดยไม่เปลี่ยนแปลง |
| `402` | ไม่สามารถจัดสรรงบประมาณให้คำขอได้ หรือถึงขีดจำกัดการใช้จ่ายแล้ว | แก้ไขการเรียกเก็บเงินหรือขีดจำกัดของคีย์ก่อนลองใหม่ |
| `403` | ข้อมูลรับรองไม่มีสิทธิ์ หรือ surface ที่เข้ากันได้แมปความล้มเหลวด้านการใช้จ่ายเป็น 403 | ตรวจสอบซองข้อมูลที่ระบุไว้และใช้คีย์ที่ได้รับอนุญาต |
| `404` | ไม่พบโมเดลหรือทรัพยากร | ตรวจสอบชื่อโมเดลหรือรหัสทรัพยากรปัจจุบัน |
| `409` | ความขัดแย้งของสถานะทรัพยากร | อ่านสถานะทรัพยากรล่าสุดก่อนตัดสินใจว่าการลองใหม่ปลอดภัยหรือไม่ |
| `429` | ขีดจำกัดคำขอต่อนาทีขององค์กรหรือขีดจำกัด concurrency | ลองใหม่ด้วย exponential backoff แบบมีขอบเขตและ jitter |
| `500`, `502`, `503`, `504` | ความล้มเหลวชั่วคราวของ SandBase หรือ upstream | ลองใหม่เฉพาะเมื่อการดำเนินการปลอดภัยที่จะทำซ้ำ |

## ข้อความการยืนยันตัวตนและการจำกัดอัตรา {#authentication-and-rate-limit-messages}

ข้อความการยืนยันตัวตนที่ระบุไว้รวมถึง:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

คีย์ที่มีขอบเขตซึ่งถูกใช้เกินขอบเขตจะส่งคืน `403` พร้อม body ซ้อนแทน: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. ทรัพยากรแพลตฟอร์ม Agents จะส่งคืน `code` เดียวกันในซองข้อมูลของตนเอง

ข้อความจำกัดอัตรา LLM คือ `organization rate limit exceeded` (ขีดจำกัด requests-per-minute ขององค์กร,
ใช้ร่วมกันโดย API key ทั้งหมดขององค์กรนั้น) ขีดจำกัดของรูปภาพและโมเดลฟรี (`:free`) จะส่งคืนข้อความที่ระบุชื่อขีดจำกัดและ
การเติมเงินที่ทำให้ขีดจำกัดสูงขึ้น ปัจจุบันการตอบกลับ `429` จะไม่รวมส่วนหัว `Retry-After` หรือ `X-RateLimit-*` ค่าเริ่มต้น
ขึ้นอยู่กับระดับบัญชี; ดู [Rate limits](/guides/rate-limiting#default-limits-by-account-level) และ
[Concurrency limits](/guides/concurrency-limits#default-limits)

## การค้นหาโมเดลและทรัพยากร {#model-and-resource-lookup}

ใช้ `GET /v1/models` เพื่อค้นหา model IDs ที่เปิดใช้งาน และ `GET /v1/models/{id_or_name}` เพื่อตรวจสอบโมเดลก่อน
การทำงาน ถือว่ารหัสทรัพยากรเป็นข้อมูลทึบแสงและตรวจสอบด้วยรายการหรือการดึงข้อมูลที่เกี่ยวข้อง อย่าสร้าง
URL สำหรับ polling แบบอื่นจาก prefix ของ ID

## อัลกอริทึมการลองใหม่ {#retry-algorithm}

ใช้ exponential backoff แบบมีขอบเขตพร้อม jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

ใช้กฎเหล่านี้:

- ลองใหม่ `429` หลังจากหน่วงเวลาที่คำนวณโดยไคลเอนต์;
- ลองใหม่การตอบกลับ `5xx` ชั่วคราวเพียงจำนวนครั้งเล็กน้อยและมีขอบเขต;
- อย่าลองใหม่คำขอ `400`, `401`, `402`, `403`, หรือ `404` ที่ไม่เปลี่ยนแปลง;
- ตรวจสอบ idempotency ก่อนทำซ้ำคำขอ create, trigger, หรือ external-action ใด ๆ;
- เก็บผลลัพธ์บางส่วนไว้เมื่อ stream ล้มเหลว และตัดสินใจว่าการดำเนินต่อหรือเริ่มใหม่ปลอดภัยหรือไม่;
- แสดงสถานะ HTTP สุดท้ายและข้อผิดพลาดเฉพาะ endpoint ที่ถูกทำให้ไม่ระบุตัวตนแล้วให้ผู้เรียก

## ข้อผิดพลาดของแพลตฟอร์ม Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, และ Secrets จะส่งคืนซองข้อมูลเดียวกัน สำหรับรหัสส่วนใหญ่ `message` จะเป็นประโยคคงที่ที่ปลอดภัย; `invalid_request` อาจมีคำอธิบายสั้น ๆ เช่น รูปแบบอินพุตหรือ option ใดที่ไม่รองรับ แยกตาม `code` ไม่ใช่ตาม `message`

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` คือ `authentication_error` สำหรับ 401, `server_error` สำหรับ 5xx, และ `invalid_request_error` ในกรณีอื่น

| HTTP | `code` | ความหมาย | สิ่งที่ต้องทำ |
|---|---|---|---|
| 400 | `invalid_request` | ฟิลด์ผิดรูปแบบหรือไม่รู้จัก, การตรวจสอบล้มเหลว, หรือ option ที่ไม่รองรับ | แก้ไขคำขอ; อย่าลองใหม่โดยไม่เปลี่ยนแปลง |
| 400 | `skill_not_found` | Skill หรือเวอร์ชันที่อ้างถึงไม่พร้อมใช้งาน | แก้ไข `skills` ของ Agent |
| 401 | `unauthorized` | ส่วนหัว API key ขาดหาย, ไม่ถูกต้อง, หรือขัดแย้งกัน | ตรวจสอบ `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | ถึงขีดจำกัดการใช้จ่ายของคีย์หรือยอดคงเหลือขององค์กรหมดแล้ว | เพิ่มเครดิตหรือเพิ่มขีดจำกัด |
| 403 | `insufficient_scope` | คีย์มีขอบเขตและไม่สามารถใช้ทรัพยากร Agents ได้ | ใช้คีย์มาตรฐานที่สร้างจาก Console |
| 403 | `org_disabled` | องค์กรไม่ได้รับอนุญาตให้รัน Agents | ติดต่อ support |
| 404 | `not_found` | ทรัพยากรไม่มีอยู่ในองค์กรของคุณ | ตรวจสอบ ID |
| 409 | `conflict` | `row_version` ล้าสมัย, สถานะที่ไม่อนุญาตให้เปลี่ยนแปลง, หรือ `Idempotency-Key` ถูกใช้ซ้ำกับ body ที่ต่างกัน | อ่านทรัพยากรอีกครั้ง แล้วค่อยตัดสินใจ |
| 409 | `session_input_pending` | อินพุตก่อนหน้ายังถูกส่งอยู่ | รอ; อย่าส่งซ้ำด้วยคีย์ใหม่ |
| 409 | `session_input_expired` | การรับอินพุตหมดอายุแล้ว | ตรวจสอบประวัติก่อนส่งอีกครั้ง |
| 409 | `session_environment_unavailable` | สภาพแวดล้อมการทำงานไม่พร้อมใช้งาน | รอหรือสร้าง Session ใหม่ |
| 413 | `request_too_large` | body ของคำขอ หรือการกำหนดค่า Session ที่ถูกตรึงจาก body นั้น มีขนาดเกินขีดจำกัด | ส่ง body ที่เล็กลง; อย่าลองใหม่โดยไม่เปลี่ยนแปลง |
| 429 | `quota_exceeded` | เกินโควตาของ Agents | ลองใหม่ภายหลัง |
| 502 | `executor_rejected`, `executor_contract_error` | ชั้นการทำงานปฏิเสธคำขอหรือให้คำตอบที่ไม่คาดคิด | ตรวจสอบการกำหนดค่า Agent แล้วลองใหม่ |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | dependency ไม่พร้อมใช้งานชั่วคราว | ลองใหม่ด้วย backoff และ `Idempotency-Key` เดิม |

`skill_runtime_incompatible` อาจปรากฏได้เช่นกัน; จะถูกส่งคืนเป็น 503 พร้อมข้อความ `internal error`

## ความล้มเหลวของการสตรีม {#streaming-failures}

หลังจากการตอบกลับแบบ streaming เริ่มต้นแล้ว ความล้มเหลวอาจมาถึงในรูปแบบ stream ของโปรโตคอลแทนที่จะเป็น
สถานะ HTTP ใหม่ ให้ถือว่า stream ไม่สมบูรณ์ ปิดมัน เก็บเนื้อหาบางส่วนที่แอปพลิเคชันต้องใช้ไว้ และ
ลองใหม่เฉพาะเมื่อคำขอปลอดภัยที่จะทำซ้ำ

## ดูเพิ่มเติม {#see-also}

- [รหัสข้อผิดพลาด](/api-reference/errors) — รูปแบบการตอบกลับสาธารณะและสถานะ HTTP ที่พบบ่อย
- [Rate limits](/guides/rate-limiting) — การจัดการ 429 และการทำให้คำขอราบรื่น
- [ข้อผิดพลาดและการลองใหม่](/guides/error-handling) — รูปแบบการนำไปใช้
- [การยืนยันตัวตน](/api-reference/authentication) — ข้อมูลรับรองที่รองรับและวงจรชีวิตของคีย์
---
i18nSource: 1ca587f67952664e
title: การยืนยันตัวตน API
description: ยืนยันตัวตน SandBase APIs ด้วย Bearer token และ header คีย์ API ที่รองรับและเข้ากันได้กับโปรโตคอล
---

# การยืนยันตัวตน {#authentication}

SandBase ใช้ API keys เพื่อยืนยันตัวตนคำขอ public API หน้านี้ครอบคลุมวิธีการผสานรวมที่รองรับและแนวปฏิบัติในการจัดการคีย์ การยืนยันตัวตนของ Console และ internal APIs ของมันไม่ใช่ส่วนหนึ่งของสัญญา public API

## วิธีการยืนยันตัวตน {#authentication-methods}

Standard SandBase `/v1/*` endpoints ต้องใช้ Bearer token ส่วน Anthropic Messages และ Google Gemini-compatible operations ยังรองรับตำแหน่ง API key แบบ native ที่เข้ากันได้กับ SDK ของตนด้วย

### Bearer token {#bearer-token}

ใส่คีย์ใน `Authorization` header:

```http
Authorization: Bearer sk-your-api-key
```

นี่คือวิธีมาตรฐานที่ OpenAI-compatible SDKs ใช้

### Anthropic Messages: x-api-key header {#anthropic-messages-x-api-key-header}

ใส่คีย์ใน `x-api-key` header:

```http
x-api-key: sk-your-api-key
```

Header นี้รองรับเฉพาะ `POST /v1/messages` เท่านั้น public endpoints อื่นจะไม่ดึงค่านี้ออกมา; ให้ใช้ Bearer authentication สำหรับ Chat Completions, `/v1/run`, และ resource APIs

### ลำดับความสำคัญ {#priority}

สำหรับ `POST /v1/messages` เท่านั้น `x-api-key` จะมีลำดับความสำคัญเมื่อมีทั้งสอง headers อยู่

### Google Gemini-compatible API keys {#google-gemini-compatible-api-keys}

Gemini GenerateContent และ Interactions operations ยอมรับ `x-goog-api-key`, `Authorization: Bearer …`, หรือ query parameter `key` ตามลำดับความสำคัญนั้น แนะนำให้ใช้ header เพราะ credentials ใน query string อาจปรากฏใน logs และ browser history ดู [Google Gemini](/api-reference/gemini-generate-content) และ [Gemini Interactions](/api-reference/gemini-interactions) สำหรับ paths ที่รองรับ

### ตรรกะการดึงค่า {#extraction-logic}

Standard endpoints อ่านเฉพาะ `Authorization: Bearer <key>` เท่านั้น Anthropic Messages middleware อ่าน `x-api-key` ก่อน แล้วจึง fallback ไปที่ Bearer header Agents platform resources ยอมรับ `Authorization: Bearer` หรือ `X-API-Key` (ดูด้านล่าง) [webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) ก็ยอมรับ header ใดก็ได้เช่นกัน และจะใช้ Bearer header เมื่อมีทั้งสองอย่าง หากไม่มี credential ที่รองรับจะคืนค่า `401 Unauthorized`

### Agents platform resources {#agents-platform-resources}

`/v1/agents*` (รวมถึง `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
และ `/v1/skills*` ยอมรับคีย์ใน header ใดก็ได้:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- หากส่งทั้ง `Authorization: Bearer` และ `X-API-Key` ต้องเป็นคีย์เดียวกัน; ถ้าค่าต่างกันจะคืน `401 unauthorized` การส่ง header เดิมซ้ำก็จะคืน 401 เช่นกัน
- `OpenAI-Beta` เป็น optional หากมี ต้องเป็น `agents=v1`
- คำขออ่านต้องมี permission `agents.read` และคำขอเขียนต้องมี `agents.write` คีย์มาตรฐานที่สร้างจาก Console จะมีทั้งสองอย่าง คีย์ SandBase-issued ที่มี scope เฉพาะ เช่น CLI Login keys จะคืน `403 insufficient_scope`
- `402 spending_limit_exceeded` หมายความว่า spending limit ของคีย์หรือยอดคงเหลือขององค์กรหมดแล้ว
- ความล้มเหลวจะใช้ [Agents error envelope](/api-reference/errors#agents-platform-errors) ไม่ใช่รูปแบบ `{"error": "…"}` แบบแบนที่แสดงด้านล่าง

## รูปแบบ API key {#api-key-format}

API keys ใหม่ที่สร้างจาก Console จะมีรูปแบบนี้:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| องค์ประกอบ | คำอธิบาย |
|-----------|-------------|
| `sk-` | prefix มาตรฐานของ "secret key" |
| `xxxx...` | อักขระฐานสิบหก 64 ตัวที่สร้างจาก 32 random bytes |

Legacy `sk-sb-...` keys ยังใช้งานได้จนกว่าจะหมดอายุหรือถูกเพิกถอน Clients ควรถือว่าคีย์เป็น opaque strings
แทนที่จะปฏิเสธ credential โดยอิงจาก prefix หรือความยาว

::: warning
อย่าเปิดเผย API key ของคุณในโค้ดฝั่ง client, public repositories, หรือ logs เด็ดขาด ให้ถือว่าเหมือนรหัสผ่าน
:::

## สร้าง API keys {#create-api-keys}

### ผ่าน Console {#via-console}

1. ลงชื่อเข้าใช้ [SandBase Console](https://www.sandbase.ai/console)
2. เปิด **Developer → API Keys**
3. คลิก **New key**
4. ตั้งชื่อคีย์ให้สื่อความหมาย (เช่น "Production Backend", "Development")
5. คัดลอกคีย์ทันที — จะไม่แสดงอีกครั้ง

### คุณสมบัติของคีย์ {#key-properties}

| คุณสมบัติ | คำอธิบาย |
|----------|-------------|
| Name | ป้ายชื่อที่อ่านเข้าใจได้สำหรับการระบุ |
| Organization | org ที่คีย์นี้เป็นของ |
| Enabled | คีย์นี้ใช้งานอยู่หรือไม่ |
| Spending Limit | ขีดจำกัดการใช้จ่ายต่อคีย์แบบ optional |
| Expires At | วันที่หมดอายุแบบ optional |
| Created At | เวลาที่สร้างคีย์ |

คีย์มาตรฐานที่สร้างจาก Console ใช้การเข้าถึงระดับ organization ไปยัง public API ที่มีเอกสารกำกับ Credentials ที่ SandBase-issued เช่น CLI Login keys สามารถมี scope ที่จำกัดได้ Console ไม่แสดง scopes ที่ผู้ใช้เลือกสำหรับคีย์มาตรฐาน

## วงจรชีวิตของคีย์ {#key-lifecycle}

### การหมุนเวียน {#rotation}

วิธีหมุนเวียนคีย์:

1. สร้างคีย์ใหม่ใน Console
2. อัปเดตแอปพลิเคชันของคุณให้ใช้คีย์ใหม่
3. ตรวจสอบว่าคีย์ใหม่ใช้งานได้ใน production
4. เพิกถอนคีย์เก่า

::: tip
ควรสร้างคีย์ใหม่ก่อนเพิกถอนคีย์เก่าเสมอ เพื่อหลีกเลี่ยง downtime
:::

### การเพิกถอน {#revocation}

คีย์ที่ถูกเพิกถอนไม่สามารถยืนยันตัวตนคำขอใหม่ได้ API จะคืน `401 Unauthorized` พร้อมข้อความ:

```json
{"error":"API key has been revoked"}
```

### การหมดอายุ {#expiration}

คีย์สามารถกำหนดวันหมดอายุได้แบบ optional คีย์ที่หมดอายุจะคืน `401 Unauthorized` พร้อมข้อความ:

```json
{"error":"API key has expired"}
```

## ข้อกำหนดการยืนยันตัวตนของ Endpoint {#endpoint-authentication-requirements}

| Endpoint | วิธี Auth | คำอธิบาย |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI-compatible Responses API |
| `POST /v1/messages` | API Key (Bearer or x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, or query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer or X-API-Key) | Agents platform resources |

SandBase Console ใช้ browser authentication flow แยกต่างหาก คำขอภายในของมันไม่ใช่ public endpoints ที่รองรับ และต้องไม่ถูกใช้โดย integrations

## การแยกองค์กร {#organization-isolation}

API keys ถูกกำหนดขอบเขตตาม organization เมื่อคุณยืนยันตัวตนด้วยคีย์:

- คุณสามารถเข้าถึงได้เฉพาะ resources ที่เป็นของ organization ของคุณเท่านั้น
- การใช้งานและการเรียกเก็บเงินจะถูกติดตามแยกตาม organization

## การตอบกลับข้อผิดพลาด {#error-responses}

| HTTP Status | Message | สาเหตุ |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | ไม่มีการส่งคีย์ |
| 401 | `invalid API key` | ไม่พบคีย์ในฐานข้อมูล |
| 401 | `API key has been revoked` | คีย์ถูกปิดใช้งาน |
| 401 | `API key has expired` | คีย์เกินวันหมดอายุ |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | ถึง spending limit ระดับคีย์แล้ว; ตรวจสอบ error contract ที่มีเอกสารกำกับของ endpoint นั้น |
| 403 | `API key is not authorized for this endpoint` | ใช้ scoped key กับ endpoint ที่อยู่นอก scope ของมัน |

ข้อความเหล่านี้จะมาใน body แบบแบน `{"error":"<message>"}` ยกเว้นข้อผิดพลาด scope ของ `403` บน model และ account endpoints จะใช้ `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
บน Agents platform resources จะใช้ [Agents error envelope](/api-reference/errors#agents-platform-errors) พร้อม `code` `insufficient_scope`
## แนวปฏิบัติที่ดีที่สุดด้านความปลอดภัย {#security-best-practices}

### ควรทำ {#do}

- **เก็บคีย์ไว้ในตัวแปรสภาพแวดล้อม** — อย่า hardcode คีย์ลงในซอร์สโค้ด
- **ใช้คีย์แยกกันตามแต่ละสภาพแวดล้อม** — ใช้คีย์คนละชุดสำหรับ dev, staging, production
- **กำหนดวันหมดอายุ** — เลือกช่วงเวลาหมุนเวียนที่เหมาะสมกับนโยบายความปลอดภัยของคุณ
- **ติดตามการใช้งาน** — ตรวจสอบ Console สำหรับกิจกรรมที่ผิดปกติ
- **ใช้ standard keys เฉพาะกับ workloads ที่ต้องการ public API access เท่านั้น** — เก็บ scoped CLI Login credentials ไว้ใน flow ที่จัดการไว้ของมัน

### ไม่ควรทำ {#don-t}

- **อย่า commit คีย์ลงใน version control** — เพิ่ม `.env` ลงใน `.gitignore`
- **อย่าใช้คีย์เดียวร่วมกันกับแอปพลิเคชันที่ไม่เกี่ยวข้องกัน** — การแยกคีย์ช่วยให้การหมุนเวียนและการตอบสนองต่อเหตุการณ์ปลอดภัยขึ้น
- **อย่าเปิดเผยคีย์ในโค้ดฝั่ง client** — ให้ proxy ผ่าน backend ของคุณเสมอ
- **อย่า log API keys** — ปกปิดคีย์ใน application logs

### ตัวอย่างตัวแปรสภาพแวดล้อม {#environment-variable-example}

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

## การจำกัดอัตราตามคีย์ {#rate-limiting-by-key}

Request limits ถูกกำหนดต่อ organization ตามระดับบัญชีของมัน และถูกแชร์โดย API keys ทั้งหมดขององค์กรนั้น ดังนั้นการสร้างคีย์เพิ่มจึงไม่ทำให้เพิ่มขึ้น API จะไม่ส่ง headers ของ remaining-quota

ดู [Rate Limiting](/guides/rate-limiting) สำหรับรายละเอียดเกี่ยวกับ limits และการจัดการ 429 responses
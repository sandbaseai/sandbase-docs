---
i18nSource: eadadb3edba4094d
title: เอกสารที่อ่านได้โดย AI
description: ทุกอย่างที่เอเจนต์ AI ต้องใช้เพื่อค้นหาและใช้งาน SandBase API — สรุปหน้าเดียว.
---

# ภาพรวม API ที่เป็นมิตรกับ AI {#ai-friendly-api-overview}

::: info ข้อตกลงของ Session
Session (`ses_*`) หนึ่งรายการจะรัน Agent เวอร์ชันที่บันทึกไว้เพียงหนึ่งเวอร์ชัน; สร้างโดยตรงด้วย `POST /v1/agents/sessions`. อินสแตนซ์ขณะรันยังคงเป็นภายในและจะไม่ถูกส่งคืน
:::

> เอกสารอ้างอิงแบบกระชับสำหรับทั้งมนุษย์และ Agent AI สำหรับเวอร์ชันข้อความล้วนที่ปรับให้เหมาะกับการนำเข้าโดย LLM ดู [`llms.txt`](https://www.sandbase.ai/docs/llms.txt)

## SandBase คืออะไร? {#what-is-sandbase}

SandBase เป็นแพลตฟอร์มโครงสร้างพื้นฐานสำหรับ Agent AI คีย์ API เดียวสามารถเข้าถึง Models และ APIs ที่เปิดใช้งานได้ครอบคลุมภาษา รูปภาพ วิดีโอ เสียง การค้นหา และข้อมูล รวมถึงเวิร์กโฟลว์ของ Agent ค้นพบแค็ตตาล็อกปัจจุบันแทนที่จะอ้างอิงจำนวนคงที่

## URL ฐานของ API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## การยืนยันตัวตน {#authentication}

คำขอทั้งหมดต้องใช้ Bearer token:

```
Authorization: Bearer sk-YOUR_KEY
```

รับคีย์ของคุณได้ที่ [Developer → API Keys](https://www.sandbase.ai/console/keys)

## ตัวอย่างด่วน {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## API หลัก {#core-apis}

| Method | Route | Description |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | แชตที่เข้ากันได้กับ OpenAI; ความสามารถเสริมขึ้นอยู่กับ model ที่เลือก |
| `POST` | `/v1/messages` | API messages ที่เข้ากันได้กับ Anthropic |
| `POST` | `/v1/run` | ส่งการสร้างผลลัพธ์ของ model โดยใช้ schema เฉพาะของ model นั้น |
| `GET` | `/v1/run/{id}` | ตรวจสอบสถานะการสร้างแบบ async และดึงผลลัพธ์ |
| `GET` | `/v1/models` | แสดงรายการ logical models ที่เปิดใช้งาน; ค่าเริ่มต้นคือประเภท LLM |
| `GET` | `/v1/models/{id_or_name}` | ดูรายละเอียด model, schema, capabilities และราคา |
| `GET` | `/v1/tasks/{task_id}/cost` | ดูต้นทุนและการใช้งานของ task |

## กลุ่ม API เพิ่มเติม {#additional-api-groups}

นอกเหนือจาก API การสร้างหลักแล้ว SandBase ยังมี API สำหรับการจัดการวงจรชีวิตของ Agent ดู [AI API Guide](./full) สำหรับเวิร์กโฟลว์ทั่วไป และ [OpenAPI specification](https://www.sandbase.ai/docs/openapi.yaml) สำหรับสัญญาแบบครบถ้วน

| Group | Key routes | Purpose |
|-------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | สร้างและกำหนดเวอร์ชันของนิยาม Agent ที่บันทึกไว้ |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | รัน Agent, ส่งอินพุต และสตรีมอีเวนต์แบบสด |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | ชุดคำสั่งแบบมีเวอร์ชันที่ Agent เมานต์ |
| **MCP Connections and Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | เครื่องมือ MCP ระยะไกลผ่าน HTTPS และ Bearer token แบบเขียนได้อย่างเดียวของเครื่องมือเหล่านั้น |

ทรัพยากรของแพลตฟอร์ม Agents ยอมรับ `Authorization: Bearer` หรือ `X-API-Key` และส่งคืน `{"error":{"type","code","param","message"}}` เมื่อเกิดความล้มเหลว

## รูปแบบราคา {#pricing-model}

จ่ายตามการใช้งาน ราคาเฉพาะตาม model และอาจเปลี่ยนแปลงได้โดยไม่ขึ้นกับหน้านี้:

- **ราคาของ model**: อ่านสูตรและหน่วยปัจจุบันของ model ที่เลือกจาก `model_card`
- **ราคาของ token**: อาจรวมองค์ประกอบ input, output, cache หรือ reasoning เมื่อ model นั้นระบุไว้
- **สื่อและการดำเนินการอื่นๆ**: อาจใช้หน่วยต่อคำขอ ต่อระยะเวลา ต่อความละเอียด หรือหน่วยเฉพาะของ model อื่นๆ
- **Data APIs** (search, social, scraping, e-commerce, finance): แต่ละองค์กรได้รับ 100 การเรียกฟรีต่อวัน UTC โดยใช้ร่วมกันได้ใน Data APIs ที่เข้าเกณฑ์ทั้งหมด; หลังจากนั้นจะคิดค่าบริการต่อการเรียก ไม่ได้ถูกบล็อก ใน MCP เครื่องมือที่เข้าเกณฑ์จะแสดง `pricing.free_quota` ใน `sandbase_inspect` และ `sandbase_account` จะส่งคืน `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`) ดู [Daily free API calls](/guides/billing#daily-free-api-calls)

ค้นหา model ID ปัจจุบันด้วย `GET /v1/models` จากนั้นตรวจสอบ `GET /v1/models/{id_or_name}` ก่อนส่งคำขอ อย่าคิดว่าราคาหรือส่วนลด cache ถูกแชร์ข้ามผู้ให้บริการ

เมื่อการดำเนินการส่งคืน task ID ให้ตรวจสอบต้นทุนที่บันทึกไว้:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## ขีดจำกัดอัตรา {#rate-limits}

ขีดจำกัดต่อนาทีสำหรับคำขอ LLM, image และ free-model รวมถึงขีดจำกัด concurrency ขึ้นอยู่กับระดับบัญชีขององค์กร และถูกแชร์โดย API keys ทั้งหมดขององค์กรนั้น ดู [Rate limits](/guides/rate-limiting#default-limits-by-account-level) การตอบกลับ `429` จะไม่มี quota หรือ header `Retry-After`; ให้ใช้ exponential backoff แบบมีขอบเขตพร้อม jitter ดู [Error Guide](./errors)

---

## อ่านเพิ่มเติม {#further-reading}

- [AI API Guide](./full) — เวิร์กโฟลว์หลัก รูปแบบ request/response และตัวอย่าง curl
- [Models & Pricing](./models) — การค้นหา model แบบสด ราคา และคำแนะนำด้านความสามารถ
- [Error Guide](./errors) — รูปแบบการตอบกลับที่มีเอกสารกำกับ การจัดการ HTTP และความปลอดภัยในการ retry
- [OpenAPI Spec](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 ที่อ่านได้ด้วยเครื่อง

## เวอร์ชันข้อความล้วน (สำหรับ Agent AI) {#plain-text-versions-for-ai-agents}

| File | URL | Content |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | สรุปแบบกระชับ (~60 บรรทัด) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | คู่มือ API แบบขยายสำหรับ AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | สเปก OpenAPI 3.1 ที่อ่านได้ด้วยเครื่อง |
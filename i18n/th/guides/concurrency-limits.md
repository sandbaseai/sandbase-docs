---
i18nSource: 7ac5e20719822439
title: ขีดจำกัดการทำงานพร้อมกัน
description: จำนวนงานที่องค์กรของคุณสามารถรันได้พร้อมกัน วิธีที่ขีดจำกัดปรับตามระดับบัญชีของคุณ และวิธีจัดการ 429 และ 402 เมื่อส่งวิดีโอ
---

# ขีดจำกัดการทำงานพร้อมกัน {#concurrency-limits}

ขีดจำกัดการทำงานพร้อมกันควบคุมว่าบัญชีองค์กรของคุณสามารถมีงานที่กำลังดำเนินการอยู่ได้พร้อมกันกี่งาน ทุกองค์กรมีระดับบัญชี และระดับนั้นจะกำหนดขีดจำกัดการทำงานพร้อมกันขององค์กร เมื่อคุณถึงขีดจำกัด การส่งคำขอใหม่ไปยัง endpoint ที่ตรวจสอบด้านล่างจะถูกปฏิเสธด้วย `429` จนกว่างานที่กำลังรันอยู่หนึ่งงานจะเสร็จสิ้น งานเหล่านี้จะไม่ถูกเข้าคิว

ขีดจำกัดนี้ใช้กับทั้งองค์กร ครอบคลุมทุก API key การส่งคำขอใดบ้างที่ถูกตรวจสอบขึ้นอยู่กับ endpoint:

- `POST /v1/run` และการเรียก Platform API ผ่าน `/v1/api/{vendor}/...` จะถูกตรวจสอบสำหรับทุกประเภทโมเดล รวมถึงการทำงานของ image, audio, LLM, และ data API ที่ระดับ Bronze และ Silver ส่วนระดับ Gold และ Platinum จะนับเฉพาะงานวิดีโอ
- endpoint อื่น ๆ เช่น Chat Completions, Responses, Messages, OpenAI Images และ endpoint ที่เข้ากันได้กับ protocol ของ Gemini และ Volcengine จะตรวจสอบเฉพาะการส่งวิดีโอ

## วิธีการทำงาน {#how-it-works}

เมื่อคุณส่งงานที่ถูกตรวจสอบ SandBase จะนับงานที่องค์กรของคุณกำลังดำเนินการอยู่ในขณะนั้น ซึ่งหมายถึงงานที่อยู่ในสถานะ `pending` หรือ `running` หากจำนวนนั้นถึงขีดจำกัดของคุณแล้ว การส่งจะถูกปฏิเสธทันทีด้วย `429` จะไม่มีการสร้างงานและจะไม่มีการเรียกเก็บเงิน

ที่ระดับ Bronze และ Silver การนับจะครอบคลุมทุกคำขอที่กำลังดำเนินการอยู่ในองค์กรของคุณ ไม่ใช่เฉพาะวิดีโอเท่านั้น chat completion แบบ streaming ที่ยังเปิดอยู่เมื่อคุณส่งงานที่ถูกตรวจสอบจะใช้หนึ่งช่อง หากองค์กรเดียวกันรัน chat แบบ streaming ที่ใช้เวลานานและงานวิดีโอ ให้คำนึงถึงทั้งหมดเมื่อวางแผนความจุ ที่ระดับ Gold และ Platinum จะนับเฉพาะงานวิดีโอที่กำลังดำเนินการอยู่

ช่องจะถูกปลดทันทีที่งานเข้าสู่สถานะสุดท้าย (`completed`, `failed`, หรือ `timeout`) ไม่มีอะไรที่คุณต้องปลดด้วยตัวเอง เนื่องจากช่องจะว่างเมื่อ งานเสร็จ ไม่ใช่ตามตัวจับเวลา `429` นี้จึงแตกต่างจาก [rate limit](/guides/rate-limiting) แบบต่อนาที การรอเป็นช่วงเวลาคงที่ไม่ได้รับประกันว่าจะมีช่องว่าง ให้รอให้งานของคุณเองงานหนึ่งเสร็จแทน

## ขีดจำกัดเริ่มต้น {#default-limits}

ทุกองค์กรใหม่เริ่มต้นที่ **Bronze** โดยมีขีดจำกัด 2 งานพร้อมกัน ระดับของคุณจะเพิ่มขึ้นโดยอัตโนมัติตามจำนวนของการเติมเงินครั้งเดียวที่สำเร็จ

| ระดับ | เติมเงินครั้งเดียว | การทำงานพร้อมกัน |
|-------|-------------------|-------------------|
| Bronze | ค่าเริ่มต้น | 2 งาน |
| Silver | $10 หรือมากกว่า | 10 งาน |
| Gold | $100 หรือมากกว่า | 20 วิดีโอ |
| Platinum | $500 หรือมากกว่า | 100 วิดีโอ |
| Diamond | ติดต่อฝ่ายขาย | กำหนดเอง |

- **เติมเงินครั้งเดียว ไม่ใช่ยอดรวมสะสม** การเติมเงิน $60 สองครั้งจะทำให้คุณอยู่ที่ Silver การเติมเงิน $100 หนึ่งครั้งจะย้ายคุณไปที่ Gold
- **อัปเกรดเท่านั้น** การเติมเงินครั้งถัดไปที่มีจำนวนน้อยกว่า จะไม่ลดระดับของคุณ
- **นับเฉพาะการเติมเงินที่ชำระแล้ว** เครดิตโปรโมชัน เครดิตสมัครใช้งาน และคูปองจะไม่เปลี่ยนระดับของคุณ
- **มีผลทันที** ขีดจำกัดใหม่จะมีผลกับคำขอถัดไปของคุณเมื่อการชำระเงินสำเร็จ
- **Gold และ Platinum นับเฉพาะวิดีโอ** งานที่กำลังรันอื่น ๆ จะไม่ใช้ช่องของพวกมัน ขีดจำกัดต่อนาทีสำหรับคำขอ LLM และ image ระบุไว้ใน [Rate limits](/guides/rate-limiting#default-limits-by-account-level)

## การเพิ่มขีดจำกัดของคุณ {#increasing-your-limit}

วิธีที่ตรงที่สุดในการเพิ่มขีดจำกัดของคุณคือการเติมเงินครั้งเดียวให้ถึงเกณฑ์ถัดไปในตารางด้านบน

สำหรับวิดีโอพร้อมกันมากกว่า 100 รายการ หรือสำหรับวงเงินเครดิตรายเดือน โปรด [ติดต่อฝ่ายขาย](https://www.sandbase.ai/contact-sales) หรืออีเมล [contact@sandbase.ai](mailto:contact@sandbase.ai) เกี่ยวกับระดับ **Diamond** ขีดจำกัดของ Diamond จะตกลงร่วมกับฝ่ายขายของ SandBase ตามภาระงานของคุณ ระดับนี้จะถูกตั้งค่าโดยทีม SandBase และจะไม่เปลี่ยนแปลงจากการเติมเงิน

## การตรวจสอบเครดิตสำหรับการส่งวิดีโอ {#credit-check-on-video-submissions}

นอกเหนือจากการตรวจสอบการทำงานพร้อมกันแล้ว SandBase ยังประเมินต้นทุนของงานวิดีโอแต่ละงานก่อนยอมรับ หากค่าประมาณมากกว่าเครดิตที่คุณมีอยู่ (ยอดคงเหลือรวมกับวงเงินเครดิตใด ๆ) การส่งจะถูกปฏิเสธด้วย `402` จะไม่มีการสร้างงานและจะไม่มีการเรียกเก็บเงิน

- การส่งแต่ละครั้งจะถูกตรวจสอบเทียบกับยอดคงเหลือปัจจุบันของคุณ งานที่ยังรันอยู่ยังไม่ได้ถูกเรียกเก็บเงิน ดังนั้นควรเผื่อพื้นที่ไว้เมื่อคุณส่งวิดีโอหลายรายการพร้อมกัน
- หากราคาของโมเดลขึ้นอยู่กับผลลัพธ์ที่มีอยู่หลังจากรันเท่านั้น จะไม่สามารถประเมินต้นทุนล่วงหน้าได้ การส่งจะถูกยอมรับ และจะเรียกเก็บเงินตามปกติเมื่อ งานเสร็จสิ้น

## การจัดการข้อผิดพลาดด้านการทำงานพร้อมกัน {#handling-concurrency-errors}

### 429: ถึงขีดจำกัดการทำงานพร้อมกันแล้ว {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

จะไม่มีการส่ง header `Retry-After` ขีดจำกัดนี้ทราบล่วงหน้า ดังนั้นแนวทางที่เชื่อถือได้ที่สุดคืออย่าให้เกินขีดจำกัด จำกัดจำนวนงานวิดีโอที่อยู่ระหว่างดำเนินการฝั่งไคลเอนต์ และส่งงานถัดไปก็ต่อเมื่องานก่อนหน้าหนึ่งงานเสร็จสิ้น:

::: code-group

```python [Python]
import asyncio

MAX_CONCURRENT_VIDEOS = 2  # your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum
slots = asyncio.Semaphore(MAX_CONCURRENT_VIDEOS)

async def generate_video(submit, wait_for_result, payload):
    # Hold a slot for the whole lifetime of the task, not just the submit call.
    async with slots:
        task = await submit(payload)
        return await wait_for_result(task)

async def main(submit, wait_for_result, payloads):
    return await asyncio.gather(
        *(generate_video(submit, wait_for_result, p) for p in payloads)
    )
```

```javascript [JavaScript]
const MAX_CONCURRENT_VIDEOS = 2; // your level's limit: 2 Bronze, 10 Silver, 20 Gold, 100 Platinum

async function runAll(payloads, submit, waitForResult) {
  const results = [];
  const queue = [...payloads.entries()];

  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [index, payload] = next;
      // Each worker holds one slot until its task finishes.
      const task = await submit(payload);
      results[index] = await waitForResult(task);
    }
  }

  await Promise.all(
    Array.from({ length: MAX_CONCURRENT_VIDEOS }, worker)
  );
  return results;
}
```

:::

หากคุณยังคงได้รับ `429` เช่นเพราะบริการอื่นในองค์กรเดียวกันกำลังส่งอยู่ด้วย ให้ถอยกลับและลองใหม่ ใช้ exponential backoff พร้อม jitter และยอมแพ้หลังจากจำนวนครั้งที่กำหนดไว้ แทนที่จะลองใหม่วนลูปถี่ ๆ

### 402: เครดิตไม่เพียงพอสำหรับวิดีโอนี้ {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

อย่าลองใหม่ เติมเงิน หรือเลือกความยาวที่สั้นลงหรือความละเอียดต่ำลงซึ่งมีค่าใช้จ่ายน้อยกว่า

### API ที่เข้ากันได้ {#compatible-apis}

endpoint ที่เข้ากันได้กับ protocol จะส่งคืนข้อผิดพลาดเหล่านี้ในรูปแบบดั้งเดิมของตนเอง ตัวอย่างเช่น endpoint `/api/v3/contents/generations/tasks` ที่เข้ากันได้กับ Volcengine จะส่งคืน `RateLimitExceeded` สำหรับ `429` และ `AccountOverdueError` สำหรับ `402`

## ที่เกี่ยวข้อง {#related}

- [Rate limits](/guides/rate-limiting): ขีดจำกัดคำขอต่อนาที
- [Pricing](/guides/billing): เครดิตและการเติมเงิน
- [Errors](/api-reference/errors): รหัสข้อผิดพลาดทั้งหมด
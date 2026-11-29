---
i18nSource: a10fbae3778d48b2
title: การเรียกเก็บเงินและเครดิต
description: ตรวจสอบยอดคงเหลือขององค์กร SandBase, ซื้อเครดิตด้วย Stripe หรือ Airwallex, ตั้งค่าเติมเงินอัตโนมัติ, แลกรับคูปอง และทำความเข้าใจการควบคุมการใช้จ่ายของ API key.
---

# การเรียกเก็บเงินและเครดิต {#billing-and-credits}

หน้านี้ครอบคลุมการจัดการการเรียกเก็บเงินใน [SandBase Console](https://www.sandbase.ai/console) สำหรับอัตราและการเพิ่มประสิทธิภาพต้นทุน ดู [Pricing](/guides/billing)

SandBase เรียกเก็บเงินเวิร์กโหลดที่รองรับจากยอดคงเหลือขององค์กร ราคาปัจจุบัน ข้อเสนอ ผู้ให้บริการชำระเงิน
จำนวนเงินเติมขั้นต่ำ และความพร้อมใช้งานตามภูมิภาคจะแสดงใน Console และอาจเปลี่ยนแปลงแยกจากคู่มือนี้

## ยอดคงเหลือ {#balance}

เปิด [Developer → Billing](https://www.sandbase.ai/console/billing) หน้า **Credits** จะแสดงขององค์กรที่ใช้งานอยู่:

| Item | What it means |
|------|---------------|
| **Available balance** | พร้อมใช้งานได้ทั่วทั้ง Models และ APIs |
| **Credit limit** | วงเงินการใช้จ่ายของ workspace |
| **Current level** | ระดับบัญชี ซึ่งกำหนด [concurrency](/guides/concurrency-limits) และ [rate limits](/guides/rate-limiting) ต่อนาที |

ยอดคงเหลือเดียวกันนี้จะแสดงบนการ์ด **Balance** ของ Console Dashboard และในส่วนหัวของไซต์เมื่อคุณลงชื่อเข้าใช้แล้ว
ให้ถือว่า Console เป็นแหล่งข้อมูลที่ถูกต้องสำหรับโปรโมชันและเงื่อนไขการชำระเงิน; อย่าทำให้คำขอเครือข่ายภายในของมันเป็นอัตโนมัติ

## ซื้อเครดิต {#buy-credits}

1. เปิด [Billing](https://www.sandbase.ai/console/billing) และยืนยันว่า **Credits go to** แสดง workspace ที่คุณต้องการเติมเงิน
2. ใต้ **Buy credits** เลือกจำนวนเงินที่ตั้งไว้ล่วงหน้าหรือป้อน **Custom amount** เป็น USD จำนวนเงินเติมขั้นต่ำจะแสดงบนหน้า
3. หากมีผู้ให้บริการ **Payment provider** มากกว่าหนึ่งราย ให้เลือก **Stripe** (บัตรและกระเป๋าเงินทั่วโลก) หรือ **Airwallex** (บัตรและวิธีการชำระเงินในท้องถิ่น)
4. ตรวจสอบ **Pay**, **Bonus**, และ **Receive** ในตัวอย่างก่อน แล้วเลือก **Continue with Stripe** (หรือผู้ให้บริการที่คุณเลือก) และทำการชำระเงินที่โฮสต์ไว้ให้เสร็จสมบูรณ์
5. ยืนยันยอดคงเหลือที่อัปเดตแล้วภายใต้ **Credit transactions** ก่อนเริ่มเวิร์กโหลดที่ไวต่อต้นทุน

SandBase ไม่เก็บรายละเอียดบัตรไว้; ผู้ให้บริการเป็นโฮสต์หน้าการชำระเงิน

### โบนัสเติมเงินครั้งแรก {#first-top-up-bonus}

เมื่อบัญชีและ workspace ไม่เคยเติมเงินมาก่อน **Current offers** จะแสดงโบนัสเติมเงินครั้งแรก หน้าจะแสดง
เปอร์เซ็นต์โบนัสและเพดานของโบนัส โบนัสหนึ่งรายการใช้ได้ต่อหนึ่งบัญชีและต่อหนึ่ง workspace และการคืนเงินจะเรียกคืนโบนัส
ตามสัดส่วน โบนัสจะแสดงเป็นแถวของตัวเองใน **Credit transactions**

## เติมเงินอัตโนมัติ {#auto-top-up}

**Auto Top-up** จะเติมยอดคงเหลือด้วยบัตรที่บันทึกไว้เมื่อยอดลดต่ำกว่าค่าที่กำหนด ปัจจุบันรองรับ Stripe
เท่านั้น และมีเพียงเจ้าของ workspace และผู้ดูแลระบบเท่านั้นที่จัดการได้

1. ใต้ **Payment cards** เลือก **Add Card** และบันทึกบัตรใน Stripe
2. เลือก **Turn on auto top-up** จากนั้นตั้งค่า **When balance goes below**, **Top-up amount**, **Monthly limit** แบบเลือกได้ และบัตร
3. ทำเครื่องหมาย **I authorize these automatic charges** และยืนยัน

เมื่อถึงขีดจำกัดรายเดือนแล้ว auto top-up จะหยุดสำหรับช่วงที่เหลือของเดือนปฏิทิน (UTC) การเรียกเก็บเงินอัตโนมัติ
จะแสดงใน **Credit transactions** ด้วยช่องทาง `Auto top-up · Stripe`

## แลกคูปอง {#redeem-a-coupon}

ป้อน **Coupon code** ภายใต้ **Redeem a coupon** จากนั้นเลือก **Redeem credit** คูปองจะใช้ได้กับ workspace ที่ใช้งานอยู่
เท่านั้น ดังนั้นโปรดยืนยันองค์กรที่เลือกก่อน

## การควบคุมการใช้จ่าย {#spending-controls}

| Control | Scope | Behavior |
|---------|-------|----------|
| Organization funding boundary | ทั้งองค์กร | ยอดคงเหลือที่พร้อมใช้งานรวมกับ credit limit ที่กำหนดไว้; คำขอที่ไม่มีเงินทุนอาจส่งกลับ HTTP 402 |
| Key spending limit | ต่อ API key | เพดานต่อคีย์แบบเลือกได้ โดยมีขอบเขตจำกัดตามยอดคงเหลือขององค์กร |
| Auto top-up monthly limit | ทั้งองค์กร | จำกัดการเรียกเก็บเงินอัตโนมัติต่อเดือนปฏิทิน (UTC) |

หากต้องการตั้งค่าขีดจำกัดการใช้จ่ายต่อคีย์ ดู [API Keys](/getting-started/api-keys)

## กิจกรรมและการวิเคราะห์ {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) มีสองแท็บ:

- **Request History** แสดงรายการคำขอแต่ละรายการพร้อม API key, model, status, latency, และ cost
- **Usage** แสดงคำขอและต้นทุนในช่วง 7 หรือ 30 วัน, **Model APIs by Archived Spend**, และ **Billing Records** ทั้งสองตารางมี **Export CSV** การส่งออก billing-records มีคอลัมน์ **Free Quota** ที่ทำเครื่องหมายการเรียกที่ครอบคลุมโดยโควต้าฟรีรายวัน

[Developer → Analysis](https://www.sandbase.ai/console/analytics) เพิ่ม **Overview**, **Cost analysis**, และ
**Health diagnostics** สำหรับ 7 หรือ 30 วัน UTC ที่สมบูรณ์ล่าสุด

สำหรับราคาสาธารณะและสัญญาต้นทุนงาน ดู [Pricing and Usage](/guides/billing) และ
[Get Task Cost](/api-reference/tasks/cost)
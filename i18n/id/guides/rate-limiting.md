---
i18nSource: db83eea22d1dbfa8
title: Batas laju
description: Tangani batas laju API SandBase dengan aman menggunakan retry terbatas, jitter, antrean, dan penanganan permintaan yang sadar idempotensi.
---

# Batas laju {#rate-limits}

Organisasi Anda memiliki batas permintaan per menit yang ditetapkan oleh [level akun](/guides/concurrency-limits#default-limits) Anda.
Batas ini dibagikan oleh setiap API key di organisasi dan dihitung dalam jendela geser satu menit. Penyedia model upstream
juga dapat mengembalikan respons `429 Too Many Requests` mereka sendiri.

## Batas default berdasarkan level akun {#default-limits-by-account-level}

Level Anda ditetapkan oleh top-up berbayar tunggal terbesar Anda, seperti dijelaskan dalam [Concurrency limits](/guides/concurrency-limits#default-limits).

| Level | Top-up tunggal | Permintaan LLM / menit | Permintaan gambar / menit | Model gratis / menit |
|-------|----------------|------------------------|---------------------------|----------------------|
| Bronze | Default | 120 | 20 | 30 |
| Silver | $10 atau lebih | 600 | 60 | 60 |
| Gold | $100 atau lebih | 2,000 | 300 | 200 |
| Platinum | $500 atau lebih | 5,000 | 1,000 | 500 |
| Diamond | Hubungi sales | Kustom | Kustom | Kustom |

- **Permintaan LLM** menghitung `POST /v1/chat/completions`, `POST /v1/responses`, `POST /v1/messages`, dan endpoint Gemini `generateContent` serta `streamGenerateContent`, termasuk model gambar yang dipanggil melalui Gemini `generateContent`.
- **Permintaan gambar** menghitung model gambar yang dikirim melalui `POST /v1/run`, `POST /v1/chat/completions`, dan endpoint OpenAI Images (`/v1/images/generations`, `/v1/images/edits`). Model gambar yang dipanggil melalui Chat Completions dihitung terhadap batas LLM dan gambar sekaligus. Model gambar yang dipanggil melalui Gemini `generateContent` hanya dihitung terhadap batas LLM.
- **Model gratis** adalah model yang ID-nya berakhiran `:free`, seperti `deepseek/deepseek-v4.1-flash:free`. Model ini dihitung terpisah dari batas LLM, dan keduanya berlaku. Model berbayar dengan ID yang sama tanpa `:free` tidak memiliki batas model gratis.
- Batas **Diamond** ditetapkan untuk beban kerja Anda bersama sales SandBase. [Hubungi sales](https://www.sandbase.ai/contact-sales) untuk batas yang lebih tinggi daripada batas Platinum.
- Batas yang ditetapkan SandBase untuk organisasi Anda menggantikan batas LLM default, baik lebih tinggi maupun lebih rendah. Ini juga berlaku untuk `POST /v1/run`, `POST /v1/upload`, `POST /v1beta/interactions`, dan endpoint task yang kompatibel dengan Volcengine dan Tripo, yang tidak memiliki batas LLM default. Setiap API key di organisasi dihitung terhadap batas yang sama, jadi membuat lebih banyak key tidak akan menaikkannya.
- Jika beban kerja Anda memerlukan batas yang lebih tinggi, hubungi dukungan SandBase dengan organisasi, aplikasi, laju stabil yang diharapkan, dan laju lonjakan yang diharapkan.
- Endpoint polling seperti `GET /v1/run/{id}` tidak dihitung.

## Menangani respons 429 {#handle-a-429-response}

Respons batas laju yang dihasilkan platform untuk `/v1/*` menggunakan body error yang datar:

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{"error":"organization rate limit exceeded"}
```

Batas gambar dan model gratis mengembalikan pesan yang diawali dengan `Image rate limit reached` atau
`Free model rate limit reached` dan menyebutkan batasnya, top-up yang menaikkannya, dan (untuk model gratis) model berbayar
yang harus digunakan. Endpoint yang kompatibel dengan protokol mengembalikan `429` yang sama dalam envelope error mereka sendiri,
seperti bentuk error Anthropic atau Google. Respons yang berasal dari penyedia dapat menggunakan bentuk error
endpoint yang kompatibel dan dapat menyertakan header batas laju dari penyedia.

Header `Retry-After` dan kuota tersisa tidak dijamin tersedia. Jika `Retry-After` ada, patuhi. Jika tidak, gunakan
exponential backoff dengan jitter dan jumlah percobaan maksimum.

```python
import os
import random
import time

from openai import OpenAI, RateLimitError

client = OpenAI(
    base_url="https://api.sandbase.ai/v1",
    api_key=os.environ["SANDBASE_API_KEY"],
    max_retries=0,
)

def create_with_backoff(**request):
    for attempt in range(5):
        try:
            return client.chat.completions.create(**request)
        except RateLimitError:
            if attempt == 4:
                raise
            delay = min(2 ** attempt, 30) + random.random()
            time.sleep(delay)
```

OpenAI SDK juga mendukung retry bawaan melalui `max_retries`. Pilih salah satu: retry SDK atau
loop retry aplikasi secara sengaja agar retry tidak berlipat ganda di seluruh lapisan.

## Retry hanya operasi yang aman {#retry-only-safe-operations}

Permintaan inferensi yang diulang dapat membuat generasi kedua dan menimbulkan biaya tambahan. Retry hanya jika
aplikasi Anda menerima regenerasi. Jangan otomatis me-retry permintaan yang mengubah state kecuali operasi tersebut mendokumentasikan
idempotensi atau aplikasi Anda dapat membuktikan percobaan pertama tidak berhasil.

Untuk permintaan streaming, `429` biasanya tiba sebelum stream dimulai. Setelah byte diterima, perlakukan disconnect
sebagai generasi yang terputus, bukan mengasumsikan error batas laju. Pertahankan atau buang output parsial sesuai
dengan kebutuhan produk Anda; memulai lagi akan membuat generasi baru.

## Mengontrol throughput {#control-throughput}

- Batasi concurrency alih-alih melepas batch tak terbatas sekaligus.
- Antrekan pekerjaan yang meledak-ledak dan ratakan laju pengiriman.
- Hindari permintaan duplikat dan cache hasil yang dapat digunakan kembali ketika persyaratan privasi dan kebaruan memungkinkan.
- Gunakan key terpisah untuk kepemilikan, kontrol pengeluaran, dan pencabutan—bukan untuk melewati batas platform.
- Catat endpoint, model, status HTTP, dan body error yang sudah disanitasi untuk pemecahan masalah.
- Hubungi dukungan SandBase ketika beban kerja memerlukan batas yang lebih tinggi daripada yang disediakan level akunnya.

```python
import asyncio

semaphore = asyncio.Semaphore(8)

async def run_one(client, prompt):
    async with semaphore:
        return await client.chat.completions.create(
            model="deepseek/deepseek-v4-flash",
            messages=[{"role": "user", "content": prompt}],
        )
```

Concurrency tidak sama dengan permintaan per menit. Sesuaikan keduanya berdasarkan latensi yang diamati dan
batas level akun Anda.

::: info Panggilan API gratis harian
100 panggilan API data gratis organisasi per hari UTC adalah tunjangan penagihan, bukan batas laju. Panggilan di atasnya
akan ditagihkan per panggilan, bukan ditolak. Lihat [Panggilan API gratis harian](/guides/billing#daily-free-api-calls).
:::

::: tip Concurrency
Pengiriman task juga dibatasi oleh berapa banyak task yang dapat dijalankan organisasi Anda sekaligus, berdasarkan level akun:
setiap tipe model pada `POST /v1/run` dan `/v1/api/*` di Bronze dan Silver, serta task video di setiap endpoint.
`429` itu menyatakan `organization concurrency limit exceeded` dan akan hilang ketika task yang sedang berjalan selesai, bukan berdasarkan timer. Lihat
[Concurrency limits](/guides/concurrency-limits).
:::

## Panduan terkait {#related-guidance}

- [Penanganan error](/guides/error-handling)
- [Streaming](/guides/streaming)
- [Referensi error API](/api-reference/errors)
- [API keys](/getting-started/api-keys)
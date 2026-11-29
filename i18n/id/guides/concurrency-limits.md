---
i18nSource: 7ac5e20719822439
title: Batas konkurensi
description: Berapa banyak tugas yang dapat dijalankan organisasi Anda sekaligus, bagaimana batasnya meningkat seiring level akun Anda, dan cara menangani 429 dan 402 pada pengiriman video.
---

# Batas konkurensi {#concurrency-limits}

Batas konkurensi mengontrol berapa banyak tugas yang dapat dimiliki organisasi Anda yang sedang berjalan pada saat yang sama. Setiap organisasi memiliki level akun, dan level tersebut menetapkan batas konkurensinya. Saat Anda mencapai batas, pengiriman baru pada endpoint yang diperiksa di bawah akan ditolak dengan `429` sampai salah satu tugas yang sedang berjalan selesai. Tugas-tugas tersebut tidak diantrekan.

Batas ini berlaku untuk seluruh organisasi, di semua API key. Pengiriman mana yang diperiksa bergantung pada endpoint:

- `POST /v1/run` dan panggilan Platform API melalui `/v1/api/{vendor}/...` diperiksa untuk setiap jenis model, termasuk operasi image, audio, LLM, dan data API, pada Bronze dan Silver. Pada Gold dan Platinum hanya tugas video yang dihitung.
- Endpoint lain, seperti Chat Completions, Responses, Messages, OpenAI Images, dan endpoint yang kompatibel dengan protokol Gemini dan Volcengine, hanya memeriksa pengiriman video.

## Cara kerjanya {#how-it-works}

Saat Anda mengirim tugas yang diperiksa, SandBase menghitung tugas yang saat ini sedang berjalan di organisasi Anda, yaitu tugas dalam status `pending` atau `running`. Jika jumlah tersebut sudah mencapai batas Anda, pengiriman langsung ditolak dengan `429`. Tidak ada tugas yang dibuat dan tidak ada biaya yang dikenakan.

Pada Bronze dan Silver, hitungan mencakup setiap permintaan yang sedang berjalan di organisasi Anda, bukan hanya video. Sebuah streaming chat completion yang masih terbuka saat Anda mengirim tugas yang diperiksa menggunakan satu slot. Jika organisasi yang sama menjalankan streaming chat yang lama dan job video, perhitungkan semuanya saat merencanakan kapasitas. Pada Gold dan Platinum hanya tugas video yang sedang berjalan yang dihitung.

Satu slot akan kosong segera setelah tugas mencapai status akhir (`completed`, `failed`, atau `timeout`). Tidak ada yang perlu Anda lepaskan dari sisi Anda. Karena slot kosong saat tugas selesai, bukan berdasarkan timer, `429` ini berbeda dari [batas rate](/guides/rate-limiting) per menit. Menunggu interval tetap tidak menjamin adanya slot. Sebaliknya, tunggu sampai salah satu tugas Anda sendiri selesai.

## Batas default {#default-limits}

Setiap organisasi baru dimulai pada **Bronze**, dengan batas 2 tugas konkurensi. Level Anda meningkat secara otomatis berdasarkan jumlah satu kali top-up yang berhasil.

| Level | Satu kali top-up | Konkurensi |
|-------|------------------|------------|
| Bronze | Default | 2 tugas |
| Silver | $10 atau lebih | 10 tugas |
| Gold | $100 atau lebih | 20 video |
| Platinum | $500 atau lebih | 100 video |
| Diamond | Hubungi sales | Kustom |

- **Satu kali top-up, bukan total berjalan.** Dua top-up $60 membuat Anda tetap di Silver. Satu top-up $100 memindahkan Anda ke Gold.
- **Hanya peningkatan.** Top-up berikutnya yang lebih kecil tidak pernah menurunkan level Anda.
- **Hanya top-up berbayar.** Kredit promosi, kredit pendaftaran, dan kupon tidak mengubah level Anda.
- **Berlaku segera.** Batas baru berlaku untuk permintaan Anda berikutnya setelah pembayaran berhasil.
- **Gold dan Platinum hanya menghitung video.** Tugas lain yang sedang berjalan tidak menggunakan slot mereka. Batas per menit untuk permintaan LLM dan image tercantum di [Batas rate](/guides/rate-limiting#default-limits-by-account-level).

## Meningkatkan batas Anda {#increasing-your-limit}

Cara paling langsung untuk menaikkan batas Anda adalah dengan satu kali top-up yang mencapai ambang berikutnya pada tabel di atas.

Untuk lebih dari 100 video konkurensi, atau untuk credit line bulanan, [hubungi sales](https://www.sandbase.ai/contact-sales) atau kirim email ke [contact@sandbase.ai](mailto:contact@sandbase.ai) tentang level **Diamond**. Batas Diamond disepakati dengan sales SandBase untuk beban kerja Anda. Level ini disiapkan oleh tim SandBase dan tidak pernah diubah oleh top-up.

## Pemeriksaan kredit pada pengiriman video {#credit-check-on-video-submissions}

Bersamaan dengan pemeriksaan konkurensi, SandBase memperkirakan biaya setiap tugas video sebelum menerimanya. Jika estimasinya lebih besar daripada kredit yang tersedia (saldo ditambah credit line apa pun), pengiriman ditolak dengan `402`. Tidak ada tugas yang dibuat dan tidak ada biaya yang dikenakan.

- Setiap pengiriman diperiksa terhadap saldo Anda saat ini. Tugas yang masih berjalan belum dikenai biaya, jadi sisakan ruang saat Anda mengirim beberapa video sekaligus.
- Jika harga sebuah model bergantung pada output yang baru ada setelah model berjalan, biayanya tidak dapat diperkirakan di awal. Pengiriman diterima dan ditagih secara normal saat tugas selesai.

## Menangani error konkurensi {#handling-concurrency-errors}

### 429: batas konkurensi tercapai {#_429-concurrency-limit-reached}

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json

{
  "error": "organization concurrency limit exceeded"
}
```

Tidak ada header `Retry-After` yang dikirim. Batasnya sudah diketahui sebelumnya, jadi pendekatan paling andal adalah tidak pernah melampauinya. Batasi jumlah tugas video yang sedang Anda jalankan di sisi klien, dan hanya kirim yang berikutnya setelah yang sebelumnya selesai:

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

Jika Anda masih mendapat `429`, misalnya karena layanan lain dalam organisasi yang sama juga sedang mengirim, lakukan back off dan coba lagi. Gunakan exponential backoff dengan jitter, dan berhenti setelah jumlah percobaan yang terbatas, bukan mencoba ulang dalam loop ketat.

### 402: kredit tidak cukup untuk video ini {#_402-not-enough-credit-for-this-video}

```http
HTTP/1.1 402 Payment Required
Content-Type: application/json

{
  "error": "insufficient credit for estimated video cost"
}
```

Jangan coba lagi. Top up, atau pilih durasi yang lebih pendek atau resolusi yang lebih rendah agar biayanya lebih kecil.

### API yang kompatibel {#compatible-apis}

Endpoint yang kompatibel dengan protokol mengembalikan error ini dalam format native mereka sendiri. Misalnya, endpoint yang kompatibel dengan Volcengine `/api/v3/contents/generations/tasks` mengembalikan `RateLimitExceeded` untuk `429` dan `AccountOverdueError` untuk `402`.

## Terkait {#related}

- [Batas rate](/guides/rate-limiting): batas permintaan per menit
- [Harga](/guides/billing): kredit dan top-up
- [Error](/api-reference/errors): semua kode error
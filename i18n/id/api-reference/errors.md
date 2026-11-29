---
i18nSource: 71b2b38016497f33
title: Kesalahan API
description: Tangani kesalahan API SandBase berdasarkan status HTTP, keluarga endpoint, bentuk respons yang didokumentasikan, dan keamanan retry.
---

# Kesalahan API {#api-errors}

SandBase menggunakan kode status HTTP standar, tetapi tidak mengekspos satu body error universal. Cabangkan berdasarkan status HTTP terlebih dahulu, lalu parse skema respons yang didokumentasikan untuk endpoint yang Anda panggil. Jangan mengharuskan setiap error berisi `code`, `param`, `message`, atau `request_id`.

## Bentuk respons {#response-shapes}

Middleware inti dan beberapa endpoint `/v1/*` mengembalikan error datar:

```json
{"error":"organization rate limit exceeded"}
```

Resource platform Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*`) mengembalikan objek bergaya OpenAI dengan `code` yang stabil. Lihat [Kesalahan platform Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Events API webhook (`/events/webhooks*`) mengembalikan `{"code":<http status>,"message":"..."}`. Lihat [Webhooks](/api-reference/webhooks#authentication-and-errors).

Endpoint yang kompatibel dengan OpenAI mempertahankan envelope yang kompatibel dengan OpenAI. `POST /v1/messages` mempertahankan envelope yang kompatibel dengan Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

Gunakan [spesifikasi OpenAPI](/openapi.yaml) untuk kode status dan skema yang tepat dari operasi publik.

## Penanganan status HTTP {#http-status-handling}

| Status | Arti umum | Tindakan klien |
|---|---|---|
| `400` | Input tidak valid atau parameter tidak didukung | Perbaiki request menggunakan endpoint dan skema model yang dipilih. |
| `401` | Kredensial hilang, tidak valid, dicabut, atau kedaluwarsa | Ganti atau rotasi kredensial; jangan retry tanpa perubahan. |
| `402` | Request tidak dapat didanai atau batas pengeluaran telah tercapai | Selesaikan saldo atau batas key sebelum mencoba lagi. |
| `403` | Kredensial tidak memiliki izin, atau endpoint kompatibilitas memetakan kegagalan pengeluaran ke 403 | Periksa envelope khusus endpoint dan gunakan key yang berwenang. |
| `404` | Model atau resource tidak tersedia bagi pemanggil | Verifikasi model ID atau resource ID saat ini. |
| `409` | Konflik status resource | Baca status terbaru sebelum memutuskan apakah retry aman. |
| `422` | Input resource tidak valid secara semantik | Koreksi nilai field yang didokumentasikan. |
| `429` | Batas request per menit organisasi atau batas konkurensi | Retry dengan backoff terbatas dan jitter saat operasi aman untuk diulang. |
| `500`, `502`, `503`, `504` | Kegagalan SandBase atau upstream | Retry hanya saat operasi aman untuk diulang. |

Tidak setiap endpoint mendokumentasikan setiap status di tabel ini. Peta respons OpenAPI dari operasi adalah yang otoritatif.

## Kesalahan autentikasi {#authentication-errors}

Pesan autentikasi yang didokumentasikan meliputi:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Key dengan scope yang digunakan di luar scopenya mengembalikan `403` dengan body bertingkat sebagai gantinya: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Resource platform Agents mengembalikan `code` yang sama dalam envelope mereka sendiri.

Gunakan `Authorization: Bearer $SANDBASE_API_KEY` untuk endpoint standar. `POST /v1/messages` juga menerima `x-api-key`; endpoint Google yang kompatibel dengan protokol mendokumentasikan header key yang mereka dukung sendiri.

Key yang dicabut tidak dapat diaktifkan kembali. Buat pengganti, perbarui aplikasi yang menggunakannya, verifikasi, lalu hapus semua referensi yang tersisa ke key lama.

## Batas rate {#rate-limits}

`organization rate limit exceeded` (`429`) berarti organisasi Anda telah mencapai batas request per menit untuk LLM, yang dibagi oleh semua API key-nya. Default bergantung pada level akun Anda; batas yang telah ditetapkan SandBase untuk organisasi Anda akan menggantikannya. Request gambar dan model gratis (`:free`) memiliki batas per menit sendiri; pesan `429` mereka dimulai dengan `Image rate limit reached` atau `Free model rate limit reached` dan menyebutkan batas serta top-up yang meningkatkannya. Endpoint yang kompatibel dengan protokol mengembalikan error ini dalam envelope mereka sendiri. Lihat [Batas rate](/guides/rate-limiting#default-limits-by-account-level) untuk angkanya.

Jika respons menyertakan `Retry-After`, patuhi itu. Jika tidak, gunakan exponential backoff terbatas dengan jitter. Lihat [Batas rate](/guides/rate-limiting) untuk pola perataan request.

Pengiriman task memiliki dua pemeriksaan tambahan. `organization concurrency limit exceeded` (`429`) berarti organisasi Anda sudah memiliki sebanyak mungkin task yang sedang berjalan sesuai yang diizinkan level akunnya; ini akan hilang ketika task yang berjalan selesai. Pada Bronze dan Silver, ini berlaku untuk setiap jenis model pada `POST /v1/run` dan `/v1/api/*`, serta untuk pengiriman video pada endpoint lain. Pada Gold dan Platinum, hanya task video yang dihitung. `insufficient credit for estimated video cost` (`402`) berarti biaya estimasi lebih besar daripada saldo Anda ditambah credit line; isi ulang sebelum mencoba lagi. Lihat [Batas konkurensi](/guides/concurrency-limits).

## Keamanan retry {#retry-safety}

Gunakan urutan keputusan ini:

1. Tentukan apakah operasi sudah menghasilkan efek yang terlihat secara eksternal.
2. Jangan retry request `400`, `401`, `402`, `403`, `404`, atau `422` yang tidak berubah.
3. Untuk `409`, baca status resource saat ini sebelum retry.
4. Retry respons `429` dan transient `5xx` hanya beberapa kali dalam jumlah terbatas.
5. Sebelum mengulangi request create, trigger, upload, atau aksi eksternal, pastikan operasi bersifat idempotent atau aplikasi Anda dapat menyelesaikan duplikasi.

Penundaan yang sesuai adalah:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```
## Kesalahan platform Agents {#agents-platform-errors}

Agents, Sessions, Skills, koneksi MCP, dan Secrets mengembalikan satu envelope. Untuk sebagian besar kode, `message` adalah kalimat tetap yang aman; `invalid_request` dapat membawa penjelasan singkat, seperti bentuk input atau opsi mana yang tidak didukung. Lakukan percabangan berdasarkan `code`, bukan pada `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` adalah `authentication_error` untuk 401, `server_error` untuk 5xx, dan `invalid_request_error` selain itu.

| HTTP | `code` | Arti | Yang harus dilakukan |
|---|---|---|---|
| 400 | `invalid_request` | Field yang salah format atau tidak dikenal, validasi gagal, atau opsi yang tidak didukung | Perbaiki request; jangan coba lagi tanpa perubahan |
| 400 | `skill_not_found` | Skill atau versi yang dirujuk tidak tersedia | Perbaiki `skills` milik Agent |
| 401 | `unauthorized` | Header API key hilang, tidak valid, atau bertentangan | Periksa `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Batas pengeluaran key atau saldo organisasi habis | Tambahkan kredit atau naikkan batas |
| 403 | `insufficient_scope` | Key memiliki scope terbatas dan tidak dapat menggunakan resource Agents | Gunakan key standar yang dibuat dari Console |
| 403 | `org_disabled` | Organisasi tidak diizinkan menjalankan Agents | Hubungi support |
| 404 | `not_found` | Resource tidak ada di organisasi Anda | Periksa ID |
| 409 | `conflict` | `row_version` usang, state yang tidak mengizinkan perubahan, atau `Idempotency-Key` digunakan ulang dengan body yang berbeda | Baca resource lagi, lalu tentukan |
| 409 | `session_input_pending` | Input sebelumnya masih sedang dikirim | Tunggu; jangan kirim ulang dengan key baru |
| 409 | `session_input_expired` | Masa penerimaan input telah kedaluwarsa | Periksa riwayat sebelum mengirim lagi |
| 409 | `session_environment_unavailable` | Lingkungan eksekusi tidak tersedia | Tunggu atau buat Session baru |
| 413 | `request_too_large` | Body request, atau konfigurasi Session yang dibekukan darinya, melebihi batas ukuran | Kirim body yang lebih kecil; jangan coba lagi tanpa perubahan |
| 429 | `quota_exceeded` | Kuota Agents terlampaui | Coba lagi nanti |
| 502 | `executor_rejected`, `executor_contract_error` | Lapisan eksekusi menolak request atau menjawab secara tidak terduga | Periksa konfigurasi Agent, lalu coba lagi |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Dependensi sementara tidak tersedia | Coba lagi dengan backoff dan `Idempotency-Key` yang sama |

`skill_runtime_incompatible` juga dapat muncul; ini dikembalikan sebagai 503 dengan pesan `internal error`.

## Kegagalan streaming {#streaming-failures}

Setelah stream dimulai, error dapat muncul dalam format stream protokol tersebut alih-alih sebagai respons HTTP baru. Perlakukan stream sebagai tidak lengkap, simpan output parsial apa pun yang dibutuhkan aplikasi Anda, dan coba lagi hanya ketika membuat ulang request aman dilakukan. Jangan berasumsi setiap provider mengirim event terminal atau alasan selesai yang sama.

## Debug operasional {#operational-debugging}

Catat endpoint, status HTTP, model atau ID resource yang dipilih, timestamp, dan pengenal request aman apa pun yang dikembalikan oleh server. Jangan pernah mencatat header otorisasi, API key, nilai kredensial, atau konten prompt sensitif.

Gunakan [Developer → Activities](https://www.sandbase.ai/console/activities) untuk memeriksa riwayat request organisasi. Saat melaporkan kegagalan yang persisten, sertakan metadata request yang sudah disanitasi dan request terkecil yang dapat direproduksi.

## Lihat juga {#see-also}

- [Autentikasi](/api-reference/authentication)
- [Error dan retry](/guides/error-handling)
- [Batas rate](/guides/rate-limiting)
- [Panduan Error yang dapat dibaca AI](/for-agents/errors)
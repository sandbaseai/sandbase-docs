---
i18nSource: 5a1c3cd4c6fe37bc
title: Panduan Error yang Dapat Dibaca AI
description: Tangani error API SandBase berdasarkan keluarga endpoint, status HTTP, keamanan retry, dan bentuk respons yang didokumentasikan.
---

# Penanganan error untuk klien AI {#error-handling-for-ai-clients}

SandBase tidak mengekspos satu skema error universal. Cabangkan berdasarkan status HTTP terlebih dahulu, lalu parse bentuk respons
yang didokumentasikan untuk keluarga endpoint. Jangan berasumsi bahwa setiap respons berisi `code`, `param`, `request_id`, atau
string pesan tertentu.

## Bentuk respons publik {#public-response-shapes}

Middleware inti `/v1/*` dan beberapa endpoint model atau resource mengembalikan error datar:

```json
{"error":"organization rate limit exceeded"}
```

Resource platform Agents (`/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`,
`/v1/skills*`) mengembalikan objek bergaya OpenAI dengan `code` yang stabil. Lihat [Error platform Agents](#agents-platform-errors):

```json
{"error":{"type":"invalid_request_error","code":"invalid_request","param":null,"message":"invalid request"}}
```

Gateway yang kompatibel dengan OpenAI mempertahankan envelope yang kompatibel dengan OpenAI. `POST /v1/messages` mempertahankan
envelope yang kompatibel dengan Anthropic:

```json
{
  "type": "error",
  "error": {
    "type": "invalid_request_error",
    "message": "max_tokens is required"
  }
}
```

## Penanganan status HTTP {#http-status-handling}

| Status | Arti | Tindakan klien |
|---|---|---|
| `400` | Input tidak valid atau parameter tidak didukung | Perbaiki request menggunakan endpoint dan skema model yang dipilih. |
| `401` | Kredensial hilang, tidak valid, dicabut, atau kedaluwarsa | Ganti atau rotasi kredensial; jangan coba lagi tanpa perubahan. |
| `402` | Request tidak dapat didanai atau batas pengeluaran telah tercapai | Selesaikan penagihan atau batas key sebelum mencoba lagi. |
| `403` | Kredensial tidak memiliki izin, atau surface kompatibilitas memetakan kegagalan pengeluaran ke 403 | Periksa envelope yang didokumentasikan dan gunakan key yang berwenang. |
| `404` | Model atau resource tidak ditemukan | Verifikasi nama model atau ID resource saat ini. |
| `409` | Konflik status resource | Baca status resource terbaru sebelum memutuskan apakah retry aman. |
| `429` | Batas request per menit organisasi atau batas konkurensi | Coba lagi dengan exponential backoff terbatas dan jitter. |
| `500`, `502`, `503`, `504` | Kegagalan sementara SandBase atau upstream | Coba lagi hanya ketika operasi aman untuk diulang. |

## Pesan autentikasi dan rate limit {#authentication-and-rate-limit-messages}

Pesan autentikasi yang didokumentasikan mencakup:

- `missing API key in Authorization header`
- `invalid API key`
- `API key has been revoked`
- `API key has expired`

Key dengan scope yang digunakan di luar scope-nya mengembalikan `403` dengan body bertingkat sebagai gantinya: `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`. Resource platform Agents mengembalikan `code` yang sama dalam envelope mereka sendiri.

Pesan rate limit LLM adalah `organization rate limit exceeded` (batas request-per-minute organisasi,
dibagikan oleh semua API key miliknya). Batas gambar dan model gratis (`:free`) mengembalikan pesan yang menyebutkan batas tersebut dan
top-up yang menaikkannya. Respons `429` saat ini tidak menyertakan header `Retry-After` atau `X-RateLimit-*`. Default
bergantung pada level akun; lihat [Rate limits](/guides/rate-limiting#default-limits-by-account-level) dan
[Concurrency limits](/guides/concurrency-limits#default-limits).

## Pencarian model dan resource {#model-and-resource-lookup}

Gunakan `GET /v1/models` untuk menemukan ID model yang diaktifkan dan `GET /v1/models/{id_or_name}` untuk memeriksa model sebelum
eksekusi. Perlakukan ID resource sebagai opak dan verifikasi dengan operasi list atau get yang relevan. Jangan membangun URL polling
yang berbeda dari prefix ID.

## Algoritma retry {#retry-algorithm}

Gunakan exponential backoff terbatas dengan jitter:

```text
delay = min(base_delay * 2^attempt, max_delay) + random_jitter
```

Terapkan aturan berikut:

- retry `429` setelah delay yang dihitung klien;
- retry respons `5xx` sementara hanya beberapa kali dalam jumlah terbatas;
- jangan retry request `400`, `401`, `402`, `403`, atau `404` yang tidak berubah;
- periksa idempotency sebelum mengulangi request create, trigger, atau external-action apa pun;
- pertahankan output parsial ketika stream gagal dan putuskan apakah melanjutkan atau memulai ulang aman;
- tampilkan status HTTP akhir dan error endpoint-spesifik yang telah disanitasi kepada pemanggil.

## Error platform Agents {#agents-platform-errors}

Agents, Sessions, Skills, MCP connections, dan Secrets mengembalikan satu envelope. Untuk sebagian besar code, `message` adalah kalimat tetap yang aman; `invalid_request` dapat membawa penjelasan singkat, seperti bentuk input atau opsi mana yang tidak didukung. Cabangkan berdasarkan `code`, bukan berdasarkan `message`.

```json
{"error":{"type":"invalid_request_error","code":"conflict","param":null,"message":"conflicting request"}}
```

`type` adalah `authentication_error` untuk 401, `server_error` untuk 5xx, dan `invalid_request_error` selain itu.

| HTTP | `code` | Arti | Yang harus dilakukan |
|---|---|---|---|
| 400 | `invalid_request` | Field salah format atau tidak dikenal, validasi gagal, atau opsi yang tidak didukung | Perbaiki request; jangan retry tanpa perubahan |
| 400 | `skill_not_found` | Skill atau versi yang dirujuk tidak tersedia | Perbaiki `skills` Agent |
| 401 | `unauthorized` | Header API key hilang, tidak valid, atau bertentangan | Periksa `Authorization` / `X-API-Key` |
| 402 | `spending_limit_exceeded` | Batas pengeluaran key atau saldo organisasi habis | Tambahkan kredit atau naikkan batas |
| 403 | `insufficient_scope` | Key memiliki scope dan tidak dapat menggunakan resource Agents | Gunakan key standar yang dibuat Console |
| 403 | `org_disabled` | Organisasi tidak diizinkan menjalankan Agents | Hubungi dukungan |
| 404 | `not_found` | Resource tidak ada di organisasi Anda | Periksa ID |
| 409 | `conflict` | `row_version` usang, status yang tidak mengizinkan perubahan, atau `Idempotency-Key` digunakan ulang dengan body berbeda | Baca lagi resource, lalu putuskan |
| 409 | `session_input_pending` | Input sebelumnya masih sedang dikirim | Tunggu; jangan kirim ulang dengan key baru |
| 409 | `session_input_expired` | Penerimaan input kedaluwarsa | Periksa riwayat sebelum mengirim lagi |
| 409 | `session_environment_unavailable` | Lingkungan eksekusi tidak tersedia | Tunggu atau buat Session baru |
| 413 | `request_too_large` | Body request, atau konfigurasi Session yang dibekukan darinya, melebihi batas ukuran | Kirim body yang lebih kecil; jangan retry tanpa perubahan |
| 429 | `quota_exceeded` | Kuota Agents terlampaui | Coba lagi nanti |
| 502 | `executor_rejected`, `executor_contract_error` | Lapisan eksekusi menolak request atau menjawab secara tak terduga | Periksa konfigurasi Agent, lalu coba lagi |
| 503 | `executor_unavailable`, `storage_unavailable`, `skill_unavailable`, `tenant_unavailable`, `tenant_provisioning_failed`, `authorization_unavailable`, `admission_unavailable`, `internal_error` | Dependensi sementara tidak tersedia | Coba lagi dengan backoff dan `Idempotency-Key` yang sama |

`skill_runtime_incompatible` juga dapat muncul; ini dikembalikan sebagai 503 dengan pesan `internal error`.

## Kegagalan streaming {#streaming-failures}

Setelah respons streaming dimulai, kegagalan dapat muncul dalam format stream protokol alih-alih sebagai status
HTTP baru. Perlakukan stream sebagai tidak lengkap, tutup, pertahankan konten parsial apa pun yang dibutuhkan aplikasi, dan
coba lagi hanya ketika request aman untuk diulang.

## Lihat juga {#see-also}

- [Error Codes](/api-reference/errors) — format respons publik dan status HTTP umum
- [Rate limits](/guides/rate-limiting) — penanganan 429 dan penghalusan request
- [Errors and retries](/guides/error-handling) — pola implementasi
- [Authentication](/api-reference/authentication) — kredensial yang didukung dan siklus hidup key
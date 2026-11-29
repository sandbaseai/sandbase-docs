---
i18nSource: 1ca587f67952664e
title: Autentikasi API
description: Autentikasi API SandBase dengan token Bearer dan header kunci API yang kompatibel dengan protokol yang didukung.
---

# Autentikasi {#authentication}

SandBase menggunakan API key untuk mengautentikasi permintaan API publik. Halaman ini membahas metode integrasi yang didukung dan praktik pengelolaan kunci. Autentikasi Console dan API internalnya bukan bagian dari kontrak API publik.

## Metode Autentikasi {#authentication-methods}

Endpoint standar SandBase `/v1/*` memerlukan token Bearer. Operasi yang kompatibel dengan Anthropic Messages dan Google Gemini juga menerima lokasi API key SDK-native mereka yang kompatibel.

### Bearer token {#bearer-token}

Sertakan kunci di header `Authorization`:

```http
Authorization: Bearer sk-your-api-key
```

Ini adalah metode standar yang digunakan oleh SDK yang kompatibel dengan OpenAI.

### Anthropic Messages: header x-api-key {#anthropic-messages-x-api-key-header}

Sertakan kunci di header `x-api-key`:

```http
x-api-key: sk-your-api-key
```

Header ini hanya didukung oleh `POST /v1/messages`. Endpoint publik lainnya tidak mengekstraknya; gunakan autentikasi Bearer untuk Chat Completions, `/v1/run`, dan API resource.

### Prioritas {#priority}

Hanya untuk `POST /v1/messages`, `x-api-key` memiliki prioritas ketika kedua header присутств.

### API key yang kompatibel dengan Google Gemini {#google-gemini-compatible-api-keys}

Operasi Gemini GenerateContent dan Interactions menerima `x-goog-api-key`, `Authorization: Bearer …`, atau parameter kueri `key`, dengan urutan prioritas tersebut. Utamakan header karena kredensial di query string dapat muncul di log dan riwayat browser. Lihat [Google Gemini](/api-reference/gemini-generate-content) dan [Gemini Interactions](/api-reference/gemini-interactions) untuk path yang didukung.

### Logika Ekstraksi {#extraction-logic}

Endpoint standar hanya membaca `Authorization: Bearer <key>`. Middleware Anthropic Messages membaca `x-api-key` terlebih dahulu lalu fallback ke header Bearer. Resource platform Agents menerima `Authorization: Bearer` atau `X-API-Key` (lihat di bawah). [Webhook Events API](/api-reference/webhooks) (`/events/webhooks*`) juga menerima salah satu header dan menggunakan header Bearer ketika keduanya ada. Kredensial yang didukung tetapi tidak ada akan mengembalikan `401 Unauthorized`.

### Resource platform Agents {#agents-platform-resources}

`/v1/agents*` (termasuk `/v1/agents/sessions*`), `/v1/mcp-connections*`, `/v1/secrets*`,
dan `/v1/skills*` menerima kunci di salah satu header:

```bash
curl https://api.sandbase.ai/v1/agents \
  -H "X-API-Key: $SANDBASE_API_KEY"
```

- Jika `Authorization: Bearer` dan `X-API-Key` keduanya dikirim, keduanya harus membawa kunci yang sama; nilai yang berbeda akan mengembalikan `401 unauthorized`. Mengulang salah satu header juga mengembalikan 401.
- `OpenAI-Beta` bersifat opsional. Jika ada, nilainya harus `agents=v1`.
- Permintaan baca memerlukan izin `agents.read` dan penulisan memerlukan `agents.write`. Kunci standar yang dibuat di Console memiliki keduanya. Kunci SandBase yang diberi scope, seperti kunci CLI Login, akan mengembalikan `403 insufficient_scope`.
- `402 spending_limit_exceeded` berarti batas pengeluaran kunci atau saldo organisasi telah habis.
- Kegagalan menggunakan [Agents error envelope](/api-reference/errors#agents-platform-errors), bukan bentuk datar `{"error": "…"}` yang ditampilkan di bawah.

## Format API key {#api-key-format}

API key baru yang dibuat di Console memiliki format ini:

```
sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

| Komponen | Deskripsi |
|-----------|-------------|
| `sk-` | Awalan standar "secret key" |
| `xxxx...` | 64 karakter heksadesimal yang dihasilkan dari 32 byte acak |

Kunci lama `sk-sb-...` tetap dapat digunakan sampai kedaluwarsa atau dicabut. Klien harus memperlakukan kunci sebagai string opak
alih-alih menolak kredensial berdasarkan awalan atau panjangnya.

::: warning
Jangan pernah mengekspos API key Anda di kode sisi klien, repositori publik, atau log. Perlakukan seperti kata sandi.
:::

## Membuat API key {#create-api-keys}

### Melalui Console {#via-console}

1. Masuk ke [SandBase Console](https://www.sandbase.ai/console)
2. Buka **Developer → API Keys**
3. Klik **New key**
4. Beri kunci nama yang deskriptif (mis., "Production Backend", "Development")
5. Salin kunci segera — kunci tidak akan ditampilkan lagi

### Properti Kunci {#key-properties}

| Properti | Deskripsi |
|----------|-------------|
| Name | Label yang mudah dibaca untuk identifikasi |
| Organization | Org tempat kunci ini berada |
| Enabled | Apakah kunci aktif |
| Spending Limit | Batas pengeluaran opsional per kunci |
| Expires At | Tanggal kedaluwarsa opsional |
| Created At | Kapan kunci dibuat |

Kunci standar yang dibuat di Console menggunakan akses tingkat organisasi ke API publik yang didokumentasikan. Kredensial yang dikeluarkan SandBase, seperti kunci CLI Login, dapat membawa scope terbatas. Console tidak mengekspos scope yang dipilih pengguna untuk kunci standar.

## Siklus hidup kunci {#key-lifecycle}

### Rotasi {#rotation}

Untuk merotasi kunci:

1. Buat kunci baru di Console
2. Perbarui aplikasi Anda untuk menggunakan kunci baru
3. Verifikasi kunci baru berfungsi di produksi
4. Cabut kunci lama

::: tip
Selalu buat kunci baru sebelum mencabut yang lama untuk menghindari downtime.
:::

### Pencabutan {#revocation}

Kunci yang dicabut tidak dapat mengautentikasi permintaan baru. API mengembalikan `401 Unauthorized` dengan pesan:

```json
{"error":"API key has been revoked"}
```

### Kedaluwarsa {#expiration}

Kunci dapat secara opsional memiliki tanggal kedaluwarsa. Kunci yang kedaluwarsa mengembalikan `401 Unauthorized` dengan pesan:

```json
{"error":"API key has expired"}
```

## Persyaratan Autentikasi Endpoint {#endpoint-authentication-requirements}

| Endpoint | Metode Auth | Deskripsi |
|----------|-------------|-------------|
| `POST /v1/chat/completions` | API Key (Bearer) | Chat Completions |
| `POST /v1/responses` | API Key (Bearer) | OpenAI-compatible Responses API |
| `POST /v1/messages` | API Key (Bearer atau x-api-key) | Anthropic Messages |
| `/v1beta/models/*` | API Key (x-goog-api-key, Bearer, atau query key) | Gemini GenerateContent |
| `/v1beta/interactions*` | API Key (x-goog-api-key, Bearer, atau query key) | Gemini Interactions |
| `/v1/agents*`, `/v1/mcp-connections*`, `/v1/secrets*`, `/v1/skills*` | API Key (Bearer atau X-API-Key) | Resource platform Agents |

SandBase Console menggunakan alur autentikasi browser yang terpisah. Permintaan internalnya bukan endpoint publik yang didukung dan tidak boleh digunakan oleh integrasi.

## Isolasi Organisasi {#organization-isolation}

API key dicakup ke sebuah organisasi. Saat Anda mengautentikasi dengan sebuah kunci:

- Anda hanya dapat mengakses resource yang termasuk dalam organisasi Anda
- Penggunaan dan penagihan dilacak per organisasi

## Respons Error {#error-responses}

| Status HTTP | Pesan | Penyebab |
|-------------|---------|-------|
| 401 | `missing API key in Authorization header` | Tidak ada kunci yang diberikan |
| 401 | `invalid API key` | Kunci tidak ditemukan di database |
| 401 | `API key has been revoked` | Kunci telah dinonaktifkan |
| 401 | `API key has expired` | Kunci melewati tanggal kedaluwarsa |
| 402 or protocol-specific 403 | `API key spending limit exceeded` | Batas pengeluaran tingkat kunci tercapai; periksa kontrak error yang didokumentasikan pada endpoint |
| 403 | `API key is not authorized for this endpoint` | Kunci dengan scope digunakan pada endpoint di luar scopenya |

Pesan-pesan ini muncul dalam body datar `{"error":"<message>"}`, kecuali error scope `403`. Pada endpoint model dan akun
, ini menggunakan `{"error":{"code":"insufficient_scope","message":"API key is not authorized for this endpoint","request_id":"..."}}`;
pada resource platform Agents mereka menggunakan [Agents error envelope](/api-reference/errors#agents-platform-errors) dengan
`code` `insufficient_scope`.
## Praktik Terbaik Keamanan {#security-best-practices}

### Lakukan {#do}

- **Simpan kunci di variabel lingkungan** — Jangan pernah menulis kunci secara hardcode di kode sumber
- **Gunakan kunci terpisah per lingkungan** — Kunci berbeda untuk dev, staging, production
- **Tetapkan tanggal kedaluwarsa** — Pilih interval rotasi yang sesuai dengan kebijakan keamanan Anda
- **Pantau penggunaan** — Periksa Console untuk aktivitas yang tidak terduga
- **Gunakan kunci standar hanya untuk workload yang memerlukan akses API publik** — Simpan kredensial CLI Login yang dibatasi dalam alur terkelolanya

### Jangan {#don-t}

- **Jangan commit kunci ke version control** — Tambahkan `.env` ke `.gitignore`
- **Jangan berbagi satu kunci di antara aplikasi yang tidak terkait** — Kunci terpisah membuat rotasi dan respons insiden lebih aman
- **Jangan mengekspos kunci di kode sisi klien** — Selalu proxy melalui backend Anda
- **Jangan log API keys** — Redaksikan kunci dalam log aplikasi

### Contoh Variabel Lingkungan {#environment-variable-example}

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

## Pembatasan Laju per Kunci {#rate-limiting-by-key}

Batas permintaan ditetapkan per organisasi berdasarkan level akun dan dibagikan oleh semua API keys-nya, jadi membuat lebih banyak
kunci tidak akan menaikkannya. API tidak mengirim header sisa kuota.

Lihat [Pembatasan Laju](/guides/rate-limiting) untuk detail tentang batas dan penanganan respons 429.
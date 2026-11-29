---
i18nSource: eadadb3edba4094d
title: Dokumentasi yang Dapat Dibaca AI
description: Semua yang dibutuhkan agen AI untuk menemukan dan menggunakan API SandBase — ringkasan satu halaman.
---

# Ikhtisar API yang Ramah AI {#ai-friendly-api-overview}

::: info Kontrak sesi
Sebuah Session (`ses_*`) menjalankan satu versi Agent yang tersimpan; buat langsung dengan `POST /v1/agents/sessions`. Instance runtime tetap internal dan tidak pernah dikembalikan.
:::

> Referensi ringkas untuk manusia dan agen AI. Untuk versi teks biasa yang dioptimalkan untuk ingestion LLM, lihat [`llms.txt`](https://www.sandbase.ai/docs/llms.txt).

## Apa itu SandBase? {#what-is-sandbase}

SandBase adalah platform infrastruktur agen AI. Satu API key dapat mengakses Models dan API yang diaktifkan di seluruh bahasa, gambar, video, audio, pencarian, dan data, plus alur kerja Agent. Temukan katalog saat ini alih-alih mengandalkan jumlah tetap.

## URL Dasar API {#api-base-url}

```
https://api.sandbase.ai/v1
```

## Autentikasi {#authentication}

Semua permintaan memerlukan Bearer token:

```
Authorization: Bearer sk-YOUR_KEY
```

Dapatkan key Anda di [Developer → API Keys](https://www.sandbase.ai/console/keys).

## Contoh Cepat {#quick-example}

```bash
curl https://api.sandbase.ai/v1/chat/completions \
  -H "Authorization: Bearer sk-YOUR_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "openai/gpt-5.6-luna",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'
```

## API Inti {#core-apis}

| Method | Route | Description |
|--------|-------------|-------------|
| `POST` | `/v1/chat/completions` | Chat yang kompatibel dengan OpenAI; kemampuan opsional bergantung pada model yang dipilih |
| `POST` | `/v1/messages` | API messages yang kompatibel dengan Anthropic |
| `POST` | `/v1/run` | Kirim generasi model menggunakan skema khusus modelnya |
| `GET` | `/v1/run/{id}` | Poll status generasi async dan ambil hasil |
| `GET` | `/v1/models` | Daftar model logis yang diaktifkan; default ke tipe LLM |
| `GET` | `/v1/models/{id_or_name}` | Dapatkan detail model, skema, kemampuan, dan harga |
| `GET` | `/v1/tasks/{task_id}/cost` | Dapatkan biaya dan penggunaan task |

## Grup API Tambahan {#additional-api-groups}

Di luar API generasi inti, SandBase menyediakan API untuk manajemen siklus hidup agent. Lihat [Panduan API AI](./full) untuk alur kerja umum dan [spesifikasi OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) untuk kontrak lengkap.

| Grup | Route Utama | Tujuan |
|------|---------------|---------|
| **Agents** | `POST /v1/agents`, `GET /v1/agents`, `POST /v1/agents/{agent_id}` | Membuat dan memberi versi pada definisi Agent yang tersimpan |
| **Sessions** | `POST /v1/agents/sessions`, `POST /v1/agents/sessions/{session_id}/events`, `GET /v1/agents/sessions/{session_id}/events` | Menjalankan Agent, mengirim input, dan melakukan stream event langsung |
| **Skills** | `POST /v1/skills`, `GET /v1/skills` | Bundel instruksi berversi yang dipasang oleh Agents |
| **Koneksi MCP dan Secrets** | `POST /v1/mcp-connections`, `POST /v1/secrets` | Tools MCP HTTPS jarak jauh dan Bearer token write-only mereka |

Resource platform Agents menerima `Authorization: Bearer` atau `X-API-Key` dan mengembalikan `{"error":{"type","code","param","message"}}` saat gagal.

## Model Harga {#pricing-model}

Bayar per penggunaan. Harga bersifat khusus model dan dapat berubah terpisah dari halaman ini:

- **Harga model**: baca formula dan unit terkini dari model yang dipilih di `model_card`
- **Harga token**: dapat mencakup komponen input, output, cache, atau reasoning saat dinyatakan oleh model tersebut
- **Media dan operasi lainnya**: dapat menggunakan unit per-request, durasi, resolusi, atau unit khusus model lainnya
- **API Data** (search, social, scraping, e-commerce, finance): setiap organisasi mendapat 100 panggilan gratis per hari UTC, dibagikan di seluruh API data yang memenuhi syarat; setelah itu, panggilan ditagih per panggilan, bukan diblokir. Di MCP, tools yang memenuhi syarat menampilkan `pricing.free_quota` di `sandbase_inspect`, dan `sandbase_account` mengembalikan `free_api_quota` (`daily_limit`, `used_today`, `remaining`, `resets_at`). Lihat [Panggilan API gratis harian](/guides/billing#daily-free-api-calls).

Temukan model ID saat ini dengan `GET /v1/models`, lalu periksa `GET /v1/models/{id_or_name}` sebelum mengirim permintaan. Jangan berasumsi bahwa harga atau diskon cache dibagikan lintas provider.

Saat sebuah operasi mengembalikan task ID, periksa biaya yang tercatat:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer sk-YOUR_KEY"
```

## Batas Rate {#rate-limits}

Batas per menit untuk permintaan LLM, gambar, dan model gratis, serta batas concurrency, bergantung pada level akun organisasi
dan dibagikan oleh semua API key miliknya. Lihat [Batas rate](/guides/rate-limiting#default-limits-by-account-level). Respons `429` tidak menyertakan header quota atau `Retry-After`; gunakan exponential backoff dengan jitter dan batas. Lihat [Panduan Error](./errors).

---

## Bacaan Lebih Lanjut {#further-reading}

- [Panduan API AI](./full) — alur kerja inti, bentuk request/response, dan contoh curl
- [Model & Harga](./models) — penemuan model langsung, harga, dan panduan kemampuan
- [Panduan Error](./errors) — bentuk respons yang didokumentasikan, penanganan HTTP, dan keamanan retry
- [Spesifikasi OpenAPI](https://www.sandbase.ai/docs/openapi.yaml) — OpenAPI 3.1 yang dapat dibaca mesin

## Versi Teks Biasa (untuk agen AI) {#plain-text-versions-for-ai-agents}

| File | URL | Konten |
|------|-----|---------|
| `llms.txt` | [/docs/llms.txt](https://www.sandbase.ai/docs/llms.txt) | Ringkasan ringkas (~60 baris) |
| `llms-full.txt` | [/docs/llms-full.txt](https://www.sandbase.ai/docs/llms-full.txt) | Panduan API yang diperluas dan berorientasi AI |
| `openapi.yaml` | [/docs/openapi.yaml](https://www.sandbase.ai/docs/openapi.yaml) | Spesifikasi OpenAPI 3.1 yang dapat dibaca mesin |
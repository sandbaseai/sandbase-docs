---
i18nSource: 9b70935eb68b9dc1
title: Harga dan Penggunaan
description: Temukan harga model terkini, periksa biaya tugas, dan kelola penagihan SandBase dengan aman.
---

# Harga dan Penggunaan {#pricing-and-usage}

SandBase menggunakan penagihan pay-as-you-go. Ketersediaan model, rumus harga, pengali cache, dan biaya khusus kemampuan dapat berubah secara independen, jadi integrasi harus membaca metadata langsung alih-alih mengandalkan tabel harga yang disalin.

## Panggilan API gratis harian {#daily-free-api-calls}

Setiap organisasi mendapatkan 100 panggilan API data gratis (pencarian, sosial, scraping, e-commerce, keuangan) per hari UTC. Kuota ini dibagi oleh semua API data yang memenuhi syarat dan semua kunci organisasi, dan direset pada 00:00 UTC. LLM dan model media tidak memenuhi syarat. Beberapa API data juga tidak memenuhi syarat: yang lebih mahal atau dihargai dengan rumus, seperti beberapa endpoint batch, endpoint crawl, Xiaohongshu PGY, dan rute Douyin Xingtu `kol-*`, ditagih sejak panggilan pertama. Untuk memeriksa sebuah tool, jalankan `sandbase_inspect`: tool yang memenuhi syarat memiliki `pricing.free_quota`, dan tool tanpa itu selalu ditagih.

- Panggilan dalam kuota tidak dikenai biaya, dan organisasi dengan saldo nol tetap dapat menggunakannya.
- Setelah panggilan ke-100, panggilan yang memenuhi syarat tetap berfungsi dan ditagih per panggilan sesuai harga yang ditampilkan tool. Panggilan tersebut tidak ditolak atau dibatasi laju karena kuota sudah habis.
- Panggilan yang tidak terpakai tidak dibawa ke hari berikutnya.

Dalam [SandBase MCP tools](/setup/), `sandbase_inspect` menandai tool yang memenuhi syarat dengan `pricing.free_quota`
(`daily_limit`, `scope`, `resets`). `sandbase_account` mengembalikan kuota hari ini sebagai `free_api_quota` dengan
`daily_limit`, `used_today`, `remaining`, dan `resets_at`; `used_today` dan `remaining` dihilangkan ketika jumlahnya
sementara tidak tersedia. Setelah sebuah run selesai, `sandbase_run` dan `sandbase_run_get` melaporkan `free_quota_status`:
`free` (ditanggung oleh kuota), `overage` (ditagih setelah kuota habis), atau `degraded` (tidak dikenai biaya
karena jumlah kuota tidak tersedia).

## Kelola penagihan di Console {#manage-billing-in-the-console}

Gunakan **Developer → Billing** untuk melihat saldo Anda, membeli kredit, menyiapkan auto top-up, menukarkan kupon, dan mengelola pengaturan penagihan yang tersedia untuk organisasi Anda. Buka **Developer → Activities → Usage** untuk ringkasan permintaan, token, dan biaya di tingkat organisasi.

::: info Batas API publik
Endpoint saldo, top-up, ekspor penagihan, dan penggunaan seluruh organisasi saat ini bukan bagian dari public API yang didukung. Jangan mengotomatiskan permintaan jaringan Console atau bergantung pada rute internal Console.
:::

## Baca harga model saat ini {#read-current-model-pricing}

Pertama, temukan model yang diaktifkan:

```bash
curl 'https://api.sandbase.ai/v1/models?q=gpt' \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Lalu minta model card lengkapnya:

```bash
curl https://api.sandbase.ai/v1/models/deepseek/deepseek-v4-flash \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Endpoint daftar dioptimalkan untuk penemuan dan sengaja menghilangkan harga token, cache, dan reasoning yang terperinci. Baca harga terperinci model yang dipilih dari `model_card` dalam respons detail. Tidak ada rumus universal yang berlaku untuk setiap LLM, model media, model embedding, atau kemampuan API.

## Periksa biaya yang tercatat untuk satu tugas {#check-one-task-s-recorded-cost}

Saat sebuah operasi mengembalikan task ID, kueri catatan penyelesaiannya:

```bash
curl https://api.sandbase.ai/v1/tasks/{task_id}/cost \
  -H "Authorization: Bearer $SANDBASE_API_KEY"
```

Respons membedakan `cost` saat ini dari `estimated_cost` dan melaporkan apakah penyelesaian sudah final. Jangan gunakan `cost` untuk rekonsiliasi penagihan sampai `settled` bernilai `true`. Catatan tugas adalah data pencarian operasional, bukan buku besar akuntansi. Gunakan catatan penagihan dan ekspor CSV yang tersedia di **Developer → Activities → Usage** untuk rekonsiliasi dan catatan jangka panjang.

## Praktik pengendalian biaya {#cost-control-practices}

- Resolusikan model card saat ini sebelum meluncurkan beban kerja baru.
- Periksa `capability_tags`, `supported_modes`, dan `unified_schema`; alternatif yang lebih murah hanya berguna jika mendukung perilaku input dan output yang diperlukan.
- Batasi konteks prompt yang tidak perlu dan tetapkan batas output-token yang sesuai saat model yang dipilih mendukungnya.
- Perlakukan caching sebagai spesifik model. Periksa model card dan field usage yang dikembalikan alih-alih mengasumsikan diskon di seluruh provider.
- Catat task ID hanya untuk pencarian biaya tugas; untuk pekerjaan `/v1/run` asinkron, catat opaque run ID yang dikembalikan dan lakukan polling `GET /v1/run/{id}` hanya selama status `pending` atau `running`.
- Gunakan kontrol pengeluaran yang tersedia di Console untuk organisasi Anda.

## Kesalahan pembayaran {#payment-errors}

Sebuah operasi API dapat mengembalikan HTTP `402` ketika organisasi tidak dapat mendanai permintaan. Amplop error bervariasi menurut surface kompatibilitas API, jadi tangani status HTTP dan objek error yang didokumentasikan alih-alih mencocokkan satu string pesan. Setelah menyelesaikan penagihan di Console, coba lagi sesuai aturan idempotency dan pemulihan operasi.

Pengiriman video juga diperiksa terhadap estimasi biayanya sebelum dimulai. Satu top-up sebesar $10 atau lebih akan menaikkan level akun Anda, yang memungkinkan lebih banyak tugas berjalan pada saat yang sama dan lebih banyak permintaan per menit. Lihat [Concurrency limits](/guides/concurrency-limits) dan [Rate limits](/guides/rate-limiting).

Lihat [Models and Pricing](/for-agents/models), [Task Cost](/api-reference/tasks/cost), dan
[Errors](/api-reference/errors) untuk kontrak publik saat ini.
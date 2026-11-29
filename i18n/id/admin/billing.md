---
i18nSource: a10fbae3778d48b2
title: Penagihan dan kredit
description: Tinjau saldo organisasi SandBase, beli kredit dengan Stripe atau Airwallex, atur isi ulang otomatis, tukarkan kupon, dan pahami kontrol pengeluaran API key.
---

# Penagihan dan kredit {#billing-and-credits}

Halaman ini membahas pengelolaan penagihan di [SandBase Console](https://www.sandbase.ai/console). Untuk tarif dan optimasi biaya, lihat [Pricing](/guides/billing).

SandBase menagih beban kerja yang didukung dari saldo organisasi. Harga saat ini, penawaran, penyedia pembayaran,
jumlah minimum top-up, dan ketersediaan regional ditampilkan di Console dan dapat berubah terlepas dari
panduan ini.

## Saldo {#balance}

Buka [Developer → Billing](https://www.sandbase.ai/console/billing). Halaman **Credits** menampilkan milik organisasi aktif:

| Item | Artinya |
|------|---------|
| **Available balance** | Siap digunakan di seluruh Models dan APIs |
| **Credit limit** | Batas pengeluaran workspace |
| **Current level** | Tingkat akun, yang menetapkan [concurrency](/guides/concurrency-limits) dan [rate limits](/guides/rate-limiting) per menit |

Saldo yang sama muncul di kartu **Balance** pada Dashboard Console dan di header situs saat Anda sudah masuk.
Anggap Console sebagai sumber kebenaran untuk promosi dan ketentuan checkout; jangan mengotomatiskan permintaan jaringan internalnya.

## Beli kredit {#buy-credits}

1. Buka [Billing](https://www.sandbase.ai/console/billing) dan pastikan **Credits go to** menampilkan workspace yang ingin Anda danai.
2. Di bawah **Buy credits**, pilih jumlah preset atau masukkan **Custom amount** dalam USD. Jumlah minimum top-up ditampilkan di halaman.
3. Jika tersedia lebih dari satu **Payment provider**, pilih **Stripe** (kartu dan dompet global) atau **Airwallex** (kartu dan metode pembayaran lokal).
4. Tinjau **Pay**, **Bonus**, dan **Receive** di pratinjau, lalu pilih **Continue with Stripe** (atau penyedia yang Anda pilih) dan selesaikan checkout yang di-host.
5. Konfirmasi saldo yang diperbarui di bawah **Credit transactions** sebelum memulai beban kerja yang sensitif terhadap biaya.

SandBase tidak pernah menyimpan detail kartu; penyedia meng-host halaman pembayaran.

### Bonus top-up pertama {#first-top-up-bonus}

Saat akun dan workspace belum pernah melakukan top-up, **Current offers** menampilkan bonus top-up pertama. Halaman ini menyatakan
persentase bonus dan batasnya. Satu bonus berlaku per akun dan per workspace, dan pengembalian dana akan mengambil kembali bonus
secara proporsional. Bonus muncul sebagai baris tersendiri di **Credit transactions**.

## Auto top-up {#auto-top-up}

**Auto Top-up** mengisi ulang saldo dengan kartu yang disimpan saat saldo turun di bawah ambang batas. Saat ini fitur ini mendukung Stripe
saja, dan hanya pemilik workspace serta admin yang dapat mengelolanya.

1. Di bawah **Payment cards**, pilih **Add Card** dan simpan kartu di Stripe.
2. Pilih **Turn on auto top-up**, lalu atur **When balance goes below**, **Top-up amount**, **Monthly limit** opsional, dan kartunya.
3. Centang **I authorize these automatic charges** dan konfirmasi.

Setelah batas bulanan tercapai, auto top-up berhenti untuk sisa bulan kalender tersebut (UTC). Tagihan otomatis
muncul di **Credit transactions** dengan channel `Auto top-up · Stripe`.

## Menukarkan kupon {#redeem-a-coupon}

Masukkan **Coupon code** di bawah **Redeem a coupon**, lalu pilih **Redeem credit**. Kupon hanya berlaku untuk
workspace aktif, jadi pastikan organisasi yang dipilih terlebih dahulu.

## Kontrol pengeluaran {#spending-controls}

| Kontrol | Cakupan | Perilaku |
|---------|---------|----------|
| Batas pendanaan organisasi | Seluruh org | Saldo tersedia ditambah credit limit yang dikonfigurasi; permintaan yang tidak didanai dapat mengembalikan HTTP 402 |
| Batas pengeluaran key | Per API key | Batas opsional per key, dibatasi oleh saldo org |
| Batas bulanan auto top-up | Seluruh org | Membatasi tagihan otomatis per bulan kalender (UTC) |

Untuk mengatur batas pengeluaran per key, lihat [API Keys](/getting-started/api-keys).

## Aktivitas dan Analisis {#activities-and-analysis}

[Developer → Activities](https://www.sandbase.ai/console/activities) memiliki dua tab:

- **Request History** mencantumkan permintaan individual dengan API key, model, status, latensi, dan biaya.
- **Usage** menampilkan permintaan dan biaya selama 7 atau 30 hari, **Model APIs by Archived Spend**, dan **Billing Records**. Kedua tabel memiliki **Export CSV**. Ekspor billing-records menyertakan kolom **Free Quota** yang menandai panggilan yang tercakup oleh kuota gratis harian.

[Developer → Analysis](https://www.sandbase.ai/console/analytics) menambahkan **Overview**, **Cost analysis**, dan
**Health diagnostics** untuk 7 atau 30 hari UTC penuh terakhir.

Untuk harga publik dan kontrak biaya tugas, lihat [Pricing and Usage](/guides/billing) dan
[Get Task Cost](/api-reference/tasks/cost).
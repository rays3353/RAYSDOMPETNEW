# 💸 Rays Dompet

**Rays Dompet** adalah aplikasi manajemen keuangan pribadi berbasis web (*Progressive Web App*) yang dikembangkan dengan kolaborasi **Claude AI** serta terintegrasi penuh dengan **Gemini AI**, **Bot Telegram 24 Jam (Cloudflare Worker)**, dan **Google Drive** untuk pencatatan otomatis, analisis cerdas, hingga pengarsipan bukti transaksi.

🌐 **Akses Web App:** [raysdompet.vercel.app](https://raysdompet.vercel.app)

![Status](https://img.shields.io/badge/Status-Online-brightgreen?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20PWA%20%7C%20Telegram%20Bot-blue?style=flat-square)
![AI](https://img.shields.io/badge/Powered%20by-Gemini%20%26%20Claude%20AI-orange?style=flat-square)

---

## 📸 Tampilan Web

| Beranda & Dompet | Transaksi |
| :---: | :---: |
| <img src="screenshots/dashboard.png" width="320" alt="Dashboard Rays Dompet"> | <img src="screenshots/transaksi.png" width="320" alt="Transaksi"> |

---

## ✨ Fitur Utama

### 1. Pencatatan Transaksi & AI OCR
* **Jenis Transaksi Lengkap:** Catat pemasukan, pengeluaran, dan transfer antar dompet lengkap dengan ikon kategori, tanggal, serta catatan.
* **Fleksibel & Cepat:** Mendukung transaksi berulang, catat banyak transaksi sekaligus, gestur geser untuk ubah/hapus, serta kategori kustom (perubahan nama kategori otomatis diperbarui ke riwayat transaksi lama).
* **Scan Struk & Bukti Transfer (Gemini AI):** Ekstrak data transaksi otomatis dari foto struk atau bukti transfer langsung melalui aplikasi web maupun bot Telegram.
* **Kontrol Riwayat:** Dilengkapi kolom *Untuk siapa* (tanggungan), pencarian cepat, filter transaksi, serta fitur pembatalan cepat (`/undo`).
* **Input Suara:** Ucapkan transaksi lewat ikon mikrofon (misalnya *"makan bakso dua puluh lima ribu gopay"*), angka berbentuk kata dikonversi otomatis dan hasilnya bisa diperiksa sebelum dicatat. Voice note ke bot Telegram juga didukung.
* **Keranjang Belanja:** Tulis barang beserta harga (`susu 25rb`, `2x telur 28rb`), lalu centang saat dibeli. Pengeluaran langsung tercatat dan saldo terpotong, hapus centang untuk membatalkan.
* **Bagikan ke raysdompet:** Dari aplikasi lain (galeri, WhatsApp, SMS) pilih *Bagikan*, lalu foto struk bisa dibaca AI atau dijadikan bukti, dan teks berisi nominal bisa langsung dicatat (APK dan PWA terpasang).

### 2. Manajemen Multi-Dompet
* **Pengelompokan Saldo:** Kelola banyak dompet bertipe **Tunai**, **E-Wallet**, dan **Bank** dengan rincian saldo per jenis di Beranda yang dapat diatur.
* **Kustomisasi & Biaya:** Atur warna dan logo dompet (teks, emoji, atau gambar), dukungan multi mata uang, serta perhitungan biaya admin transfer dan biaya bulanan otomatis.
* **Optimasi Dana:** Rekomendasi **Dompet Terbaik** untuk pembayaran (berdasarkan *cashback*, biaya admin, dan saldo bebas), saran pemindahan dana, serta fitur pencocokan saldo dengan mutasi bank/e-wallet.

### 3. Perencanaan, Kewajiban & Asisten Keuangan AI
* **Anggaran & Batas Aman:** Atur anggaran per kategori dengan peringatan otomatis di angka **80%** dan **100%**, lengkap dengan indikator batas aman pengeluaran harian.
* **Hutang, Piutang & Tagihan:** Catat hutang/piutang yang bisa dicicil, pengingat tagihan (mendukung tenor dan bayar sebagian), target tabungan bulanan, serta *wishlist* cicilan.
* **Patungan & Buku Orang:** Hitung patungan rutin secara proporsional, kelola kontak lewat Buku Orang (terintegrasi pemilih kontak di Chrome Android), dan cocokkan transaksi langsung ke tagihan/hutang/piutang.
* **Aturan Otomatis (*Jika-Maka*):** Buat aturan otomatis untuk penentuan kategori, pemindahan dana, hingga peringatan khusus.
* **Konsultasi AI:** Fitur **"Bisakah saya beli ini?"** (AI ikut mempertimbangkan alasan pembelian dan kondisi keuangan), **Tanya AI**, serta perapian kategori otomatis.
* **Tagihan Bulanan & Tahunan:** Pengingat tagihan kini mendukung periode **bulanan** maupun **tahunan** (pajak, asuransi, domain), lengkap dengan perintah teks seperti `tagihan pajak motor 500rb tahunan tgl 15 mar`.
* **Deteksi Langganan:** Mencari pembayaran berulang (Netflix, wifi, listrik, pajak) dari riwayat, menghitung total per bulan dan per tahun, lalu membuatkan pengingat tagihan dengan satu ketukan.
* **Pembagi Gaji Otomatis:** Atur pola (misalnya 50/30/20). Saat gaji tercatat, aplikasi membaginya ke dompet atau target tabungan, dengan mode *tanya dulu* atau *otomatis*.
* **Kirim ke WhatsApp:** Pesan untuk menagih piutang, mengabari hutang, merinci patungan, atau membagikan tagihan disusun otomatis dalam gaya santai, sopan, atau tegas, lengkap dengan info rekening.

### 4. Analitik, Laporan & Gamifikasi
* **Visualisasi Data:** Grafik donat dan grafik batang 6 bulan terakhir, skor kesehatan keuangan, *insight* pengeluaran, serta prediksi saldo ke depan.
* **Rekap & Motivasi:** Rekap keuangan tahunan ala *Wrapped*, kartu ringkasan siap bagikan, dan sistem gamifikasi (**Streak**, **XP**, dan **Lencana**).

### 5. Bot Telegram & Server 24 Jam (Cloudflare Worker)
* **Input Multi-Format:** Catat transaksi via chat teks, kirim foto struk, atau kirim banyak transaksi dalam satu pesan.
* **Perintah Lengkap:** Mendukung `/saldo`, `/batas`, `/pagi`, `/penutup`, `/bayar`, `/cocok`, `/periksa`, `/saran`, `/laporan`, `/insight`, `/cari`, `/hutang`, `/tagihan`, `/wishlist`, `/orang`, `/patungan`, dan `/tanggungan`, serta cek cepat pencocokan saldo (contoh: `saldo bca 2500000`).
* **Tombol Interaktif 24 Jam:** Tombol aksi langsung di bawah pesan Telegram (**Kategori**, **Dompet**, **Hapus**, **Catat lagi**, **Tanggungan**, **Cocokkan**) yang tetap aktif diproses oleh Worker meskipun aplikasi web sedang tertutup.
* **Personalisasi & Otomasi:** Pilihan gaya bahasa bot (**Santai**, **Formal**, atau **Lucu**), ringkasan pagi, penutup hari, pengingat tagihan/hutang, laporan otomatis, serta pengingat cocokkan saldo bulanan.
* **Arsitektur Tangguh:** Worker mengelola antrean dengan **KV**, *Cron Job* setiap 30 menit, mekanisme *retry* & *fallback* model otomatis saat AI sibuk, serta fitur diagnosa lewat **Tes Server**.
* **Mencatat Tanpa Membuka Aplikasi:** Saat aplikasi tertutup, Worker membaca teks seperti `makan bakso 25rb gopay`, mencatatnya, lalu membalas lengkap dengan saldo, total saldo, sisa batas harian, dan tombol. Transaksi digabung ke aplikasi saat dibuka berikutnya.
* **Voice Note:** Rekaman suara ditranskripsi Gemini lalu diproses seperti pesan teks.

### 6. Arsip Bukti Foto ke Google Drive
* **Unggah Otomatis:** Lampirkan foto saat mencatat transaksi, dari detail transaksi, atau langsung kirim foto ke bot Telegram.
* **Struktur Folder Terorganisir:** Otomatis tersimpan ke folder `Transaksi_Raysdompet` dengan sub-folder `E-Wallet`, `Pendapatan`, `Struk`, dan `Tunai` (nama folder fleksibel dan bisa memakai folder yang sudah ada).
* **Manajemen File:** Template penamaan file dapat diatur, sistem antrean unggah dengan *auto-retry*, serta **Kotak Bukti** untuk menampung foto yang belum ditautkan ke transaksi.

### 7. Tampilan, Tema & Animasi
* **6 Gaya Tema:** *Material You*, *Dari Foto*, *Aesthetic*, *Modern*, *Liquid Glass*, dan *Buatan Sendiri* (kustom warna terang/gelap, sudut kartu, jenis huruf, preset, serta kode bagikan tema).
* **Mode Adaptif:** Mode Terang, Gelap, atau Ikut Sistem, tema musiman, avatar profil (emoji/foto), dan **Mode Harian** (tema, profil, gaya bahasa bot, nominal samar, dan kunci dompet berganti otomatis berdasarkan jam atau lokasi).
* **Animasi Halus:** Animasi judul per kata saat digulir menggunakan **GSAP** dan transisi kartu interaktif menggunakan **Motion**.
* **Layar Lebar & Miring:** Di desktop, tablet, dan HP landscape, navigasi pindah ke sisi kiri, Beranda dan Analitik tampil dua kolom, dan lembar muncul sebagai jendela di tengah.
* **Isi Widget Bisa Diatur:** Pilih tiga baris isi widget (sisa batas, saldo, tagihan, target, keranjang, dan lainnya), warna, kepekatan, dan tombol, lengkap dengan pratinjau.

### 8. Keamanan, Perawatan & PWA
* **Privasi & Keamanan:** Kunci PIN aplikasi, mode privasi (samarkan nominal), dan notifikasi browser.
* **Diagnostik & Backup:** Fitur **Periksa Semua** (mengecek penyimpanan lokal, koneksi Telegram, Worker, integrasi AI, dan integritas data), backup/restore format **JSON**, ekspor **CSV**, serta Pusat Bantuan dengan fitur pencarian.
* **Siap Offline:** Mendukung instalasi **PWA** (*Progressive Web App*) untuk akses offline dan paket konfigurasi hosting **Cloudflare Pages**.


---

### 9. Aplikasi Android (APK) & Sinkron Perangkat
* **APK Capacitor:** Paket pembuat APK tersedia di folder `capacitor/` beserta panduannya (`capacitor/README-APK.md`).
* **Sinkron Perangkat:** Hubungkan versi web dan APK lewat Worker. Data dienkripsi di perangkat sebelum dikirim, dengan deteksi bentrok dan pilihan *Ambil*, *Kirim*, atau *Gabungkan*.
* **Fitur Native:** Widget layar utama, pintasan ikon, menu *Bagikan*, dan pembaca notifikasi dompet atau bank yang diubah menjadi saran transaksi yang Anda setujui.

### 10. Tur Pertama Kali & Data Contoh
* **Tur Singkat:** Muncul saat pertama kali memakai aplikasi dan bisa diulang kapan saja.
* **Data Contoh:** Isi transaksi, anggaran, tagihan, hutang, dan keranjang contoh untuk mencoba semua fitur, lalu hapus lagi dengan satu ketukan tanpa menyentuh data asli.

## application 

untuk versi aplikasi sudah tersedia offline version tetapi untuk update kedepanya sering delay dikarena keterbatasan dan lain lain

---

## 📁 Struktur Berkas Proyek

```text
├── index.html          # Aplikasi utama (Web App & UI)
├── worker.js           # Skrip Cloudflare Worker (Bot Telegram 24 jam, Cron, Antrean KV, pencatatan server)
├── drive-upload.gs     # Skrip Google Apps Script untuk unggah bukti ke Google Drive
├── sw.js               # Service Worker untuk PWA, mode offline, dan menerima menu Bagikan
├── manifest.json       # Konfigurasi PWA (instalasi, pintasan ikon, target Bagikan)
├── vercel.json         # Konfigurasi header & cache untuk Vercel
├── _headers            # Konfigurasi header keamanan & caching untuk Cloudflare Pages
├── privacy.html        # Kebijakan privasi
├── og-image.png        # Gambar pratinjau saat tautan dibagikan
├── robots.txt          # Aturan perayap mesin pencari
├── sitemap.xml         # Peta situs
├── icon-*.png          # Ikon aplikasi (termasuk maskable dan apple-touch-icon)
├── CHANGELOG.md        # Catatan perubahan tiap versi
├── PANDUAN.txt         # Dokumentasi panduan pengaturan & penggunaan
├── capacitor/          # Paket pembuat APK Android (konfigurasi, skrip pemasang, kode native)
└── screenshots/        # Folder aset gambar tampilan antarmuka aplikasi
```

---

## Ikuti Rays

- TikTok: https://www.tiktok.com/@rays_ft_elaina
- Instagram: https://www.instagram.com/rayskunnn.project
- YouTube: https://youtube.com/@rays_ft_elaina
- Discord: https://discord.gg/mv5KRpsg7m
- Dukung: https://sociabuzz.com/rayskunnn/tribe


---

## Lisensi
Belum ditentukan. Pilih lisensi (misalnya MIT) sebelum rilis publik dan tambahkan berkas `LICENSE`.

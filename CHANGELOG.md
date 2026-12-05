# Changelog

## 2.1.0
- **Tagihan bulanan dan tahunan**: pengingat tagihan kini bisa tahunan (pajak, asuransi, domain) dengan bulan dan tanggal jatuh tempo, termasuk pembayaran di muka dan pergantian tahun. Perintah teks: `tagihan pajak motor 500rb tahunan tgl 15 mar`.
- **Deteksi langganan**: mencari pembayaran berulang (mingguan, bulanan, 3 bulanan, tahunan) dari riwayat, menghitung total per bulan dan tahun, menandai yang sudah berhenti, dan membuat pengingat tagihan dengan satu ketukan.
- **Pembagi gaji otomatis**: pola alokasi (siap pakai 50/30/20) ke dompet atau target tabungan, mode tanya dulu atau otomatis, dengan alasan bila ada alokasi yang dilewati.
- **Kirim ke WhatsApp**: pesan tagih piutang, kabar hutang, rincian patungan, dan bagikan tagihan, dalam gaya santai, sopan, atau tegas, dengan info pembayaran dan nomor dari Buku Orang.
- **Bagikan ke raysdompet**: menerima foto dan teks dari menu Bagikan (APK dan PWA terpasang): baca struk dengan AI, jadikan bukti, atau catat dari teks.
- **Tur pertama kali dan data contoh**: tur singkat saat pertama dipakai, data contoh yang bisa dihapus tanpa menyentuh data asli.
- Memerlukan `npm run native` ulang untuk fitur Bagikan di APK.

## 1.10.0
- **Telegram mencatat sendiri tanpa membuka aplikasi.** Saat aplikasi tertutup, Worker membaca teks seperti "makan bakso 25rb gopay", mencatatnya, lalu membalas lengkap dengan saldo dompet, total saldo, sisa batas harian, dan tombol Kategori, Dompet, Hapus, Catat lagi, Tanggungan. Transaksinya digabung ke aplikasi saat aplikasi dibuka berikutnya. Voice note ikut tercatat dengan cara yang sama.
- Aturan baca teks di Worker disalin dari aplikasi dan diuji identik pada 34 kalimat. Saldo hitungan Worker diuji sama persis dengan saldo aplikasi setelah penggabungan.
- Tombol pada transaksi yang belum masuk aplikasi bekerja langsung di server: ubah kategori, ganti dompet, hapus (dibatalkan dan saldo dikembalikan), catat lagi, tanggungan.
- Yang tetap diteruskan ke aplikasi: perintah (/cari, hutang, tagihan, wishlist, saldo bca ...), banyak transaksi sekaligus, kalimat dengan lebih dari satu nominal, foto struk, dan dompet bukan rupiah.
- Aturan otomatis, biaya admin, dan peringatan anggaran dijalankan saat transaksi digabung ke aplikasi.
- Perlu: pasang `server/worker.js` terbaru dan buka aplikasi 1.10.0 sekali agar data dompet terkirim ke server.

## 1.9.0
- **Tampilan layar lebar dan miring** (desktop, tablet, HP landscape): navigasi pindah ke sisi kiri (ikon saja di layar sedang, dengan label di layar besar), Beranda, Dompet, dan Analitik tampil dua kolom, Pengaturan tiga kolom ubin, dan lembar (dialog) muncul sebagai jendela di tengah. Di HP miring, header dan tombol Transaksi dipadatkan agar ruang isi lebih luas.
- **Isi widget Android bisa diatur**: pilih sampai tiga baris dari 11 jenis (sisa batas harian, pengeluaran hari ini atau bulan ini, pemasukan bulan ini, total saldo, anggaran paling mepet, tagihan terdekat, target tabungan, piutang, hutang, keranjang) atau saldo dompet tertentu. Warna, kepekatan, dan tombol (Catat, Suara, Keranjang) juga bisa dipilih, lengkap dengan pratinjau. Buka Pengaturan, Widget & Pintasan Android, Atur isi widget.
- Perbaikan: halaman di HP tegak tidak lagi bisa tergeser 1 piksel ke samping.

## 1.8.0
- **Input suara**: ikon mikrofon di header. Ucapan "makan bakso dua puluh lima ribu gopay" dibaca (termasuk angka berbentuk kata), ditampilkan untuk diperiksa, lalu dicatat. Juga "keranjang susu 25 ribu" untuk keranjang belanja.
- **Voice note Telegram**: dikirim ke Gemini untuk ditranskripsi, lalu diproses seperti pesan teks. Berlaku di Worker (server 24 jam) dan di mode polling aplikasi. Butuh `server/worker.js` terbaru.
- **Android (APK)**: widget layar utama (sisa batas harian dan tombol catat cepat), pintasan ikon, dan pembaca notifikasi yang mengubah notifikasi dompet atau bank menjadi saran transaksi. Pasang dengan `npm run native` (lihat `capacitor/README-APK.md`).
- Pintasan ikon juga ada di PWA (manifest).
- Perbaikan: `capacitor/package.json` pada paket 1.7.0 kosong. Sudah diperbaiki.
- Perbaikan sinkron: data turunan yang dibuat sendiri oleh aplikasi (teks insight harian) tidak lagi dianggap perubahan, sehingga bentrok palsu antar perangkat berkurang dan pengiriman ganda tidak terjadi.
- Perbaikan tampilan: tombol header lebih kecil di layar 360px agar judul tidak terpotong.

## 1.7.0
- **Keranjang Belanja**: tulis barang dan harga ("susu 25rb", "2x telur 28rb"), lalu centang saat dibeli. Pengeluaran langsung tercatat dan saldo dompet terpotong. Hapus centang untuk membatalkan.
- Harga dan kategori diisi otomatis dari pembelian terakhir barang yang sama. Ada Centang semua, ubah harga setelah dibeli (transaksi ikut diperbarui), dan kartu pengingat di Beranda.
- Keranjang ikut tersinkron antar perangkat dan masuk ke backup.

## 1.6.9
- **Perbaikan**: Sinkron Perangkat gagal dengan pesan "Store.fix is not a function". Sekarang data dari server dimuat dan dirapikan dengan benar.
- Sinkron diuji dengan dua perangkat tiruan: tarik data, kirim, deteksi bentrok, dan Gabungkan. Token dan kunci tiap perangkat tetap aman.

## 1.6.8
- **Sinkron Perangkat**: hubungkan web dan APK Capacitor lewat Worker. Data dienkripsi di perangkat sebelum dikirim. Butuh `server/worker.js` terbaru.
- **Paket APK Capacitor** di folder `capacitor/` beserta panduannya.
- Penomoran versi baru (1.6.8). Pemeriksa versi hanya menandai versi yang benar-benar lebih baru.
- Perbaikan: Periksa Semua tidak lagi menampilkan tanda seru untuk baris Versi dan Ringkasan.
- Tentang: tautan Rays. Meta SEO, gambar pratinjau, dan kebijakan privasi.
- Backup JSON tidak memuat token dan kunci.

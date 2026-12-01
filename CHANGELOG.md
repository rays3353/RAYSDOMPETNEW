# Changelog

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

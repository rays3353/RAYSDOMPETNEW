# Changelog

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

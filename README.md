# raysdompet x claude

Aplikasi catatan keuangan pribadi yang berjalan di browser. Tanpa akun, data tersimpan di perangkat Anda.
Dibuat oleh **Rays** dengan bantuan Claude.

Versi 1.7.0 · Situs: https://raysdompet.vercel.app/

## Fitur singkat
- Dompet (tunai, e-wallet, bank), transaksi, anggaran, hutang dan piutang, tagihan dan cicilan, target tabungan, wishlist.
- Catat lewat **Telegram** (teks, foto, tombol), scan struk dan bukti transfer dengan **Gemini**.
- **Keranjang belanja**: centang barang, saldo langsung terpotong.
- Bukti foto otomatis ke **Google Drive** dengan folder dan nama file yang rapi.
- Tema (Material You, Aesthetic, Modern, Liquid Glass, buatan sendiri), mode harian, dan animasi.
- PWA: bisa dipasang di layar utama dan dipakai offline.
- **APK Android** lewat Capacitor (lihat `capacitor/README-APK.md`) dan **Sinkron Perangkat** untuk menyamakan data web dan APK.

## Memasang sendiri
1. **Web**: fork repo ini, lalu impor ke Vercel (tanpa build, folder akar). Atau unggah ke hosting statis lain.
2. **Bot Telegram 24 jam (opsional)**: tempel `server/worker.js` ke Cloudflare Worker, isi variabel dan KV sesuai `docs/PANDUAN.txt`.
3. **Bukti ke Google Drive (opsional)**: tempel `server/drive-upload.gs` ke Apps Script milik Anda.
4. Buka aplikasi, Pengaturan, lalu isi Integrasi.

## Privasi dan batasan
- Data ada di browser Anda. Kunci API disimpan tanpa enkripsi, jadi jangan pakai di perangkat bersama.
- Hasil OCR dan saran AI bisa keliru, dan bukan nasihat keuangan.
- Lihat [kebijakan privasi](privacy.html).

## Ikuti Rays
- TikTok: https://www.tiktok.com/@rays_ft_elaina
- Instagram: https://www.instagram.com/rayskunnn.project
- YouTube: https://youtube.com/@rays_ft_elaina
- Discord: https://discord.gg/mv5KRpsg7m
- Dukung: https://sociabuzz.com/rayskunnn/tribe

## Lisensi
Belum ditentukan. Pilih lisensi (misalnya MIT) sebelum rilis publik dan tambahkan berkas `LICENSE`.

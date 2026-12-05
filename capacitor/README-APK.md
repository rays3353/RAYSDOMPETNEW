# Membuat APK dengan Capacitor

APK membungkus aplikasi web di WebView Android. Penyimpanannya **terpisah** dari browser, jadi data web dan APK tidak otomatis sama.
Pakai **Pengaturan > Sinkron Perangkat** untuk menyambungkannya (butuh Worker versi 1.6.8 atau lebih baru).

## Persiapan
- Node.js LTS, Android Studio (dengan Android SDK), dan JDK bawaan Android Studio.

## Langkah dasar
```bash
cd capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run sync        # menyalin berkas web ke www lalu cap sync
npm run open        # membuka Android Studio
```
Di Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Untuk dibagikan, buat APK bertanda tangan
(**Build > Generate Signed Bundle / APK**) dan simpan berkas keystore baik-baik.

## Fitur native: widget, pintasan, pembaca notifikasi, suara (versi 1.8.0)
Jalankan sekali setelah `npx cap add android` (aman diulang):
```bash
npm install @capacitor-community/speech-recognition   # input suara di APK (opsional tapi disarankan)
npm run native      # memasang widget, pintasan ikon, pembaca notifikasi, dan izin ke proyek Android
npm run sync
npm run open
```
Skrip `native` menyalin kode Java dan sumber daya dari `capacitor/native/`, mendaftarkan plugin `RaysNative` di `MainActivity`, dan menambahkan receiver widget, layanan notifikasi, pintasan, serta izin ke `AndroidManifest.xml`.

**Widget**: tahan layar utama, pilih Widget, cari raysdompet. Isinya bisa diatur di aplikasi: Pengaturan, Widget & Pintasan Android, **Atur isi widget** (tiga baris dari berbagai jenis data, warna, kepekatan, dan tombol Catat, Suara, Keranjang). Pengaturan berlaku untuk semua widget raysdompet di perangkat itu. Angkanya diperbarui saat aplikasi dipakai (bukan dari server), dan jam pembaruannya ditampilkan.

**Bagikan ke raysdompet**: dari galeri, WhatsApp, atau SMS, pilih Bagikan lalu raysdompet. Foto struk bisa dibaca AI atau dijadikan bukti, dan teks berisi nominal bisa dicatat. `npm run native` menambahkan filter intent Bagikan ke AndroidManifest.

**Pintasan ikon**: tahan ikon aplikasi untuk Catat transaksi, Catat dengan suara, dan Keranjang belanja.

**Notifikasi menjadi saran transaksi**:
1. Buka aplikasi, Pengaturan, **Notifikasi → Transaksi**, ketuk **Buka pengaturan akses**, lalu nyalakan raysdompet.
2. Pilih aplikasi dompet atau bank yang dibaca. Daftar paketnya tebakan, jadi jalankan **Mode belajar 10 menit** untuk menemukan nama paket yang sebenarnya, lalu **Muat yang terdeteksi**.
3. Notifikasi yang memuat nominal Rp menjadi saran yang Anda setujui. Notifikasi berisi OTP, kode, atau kata sandi diabaikan.
- **Android 13 ke atas, APK di luar Play Store**: bila toggle akses abu-abu, buka Info aplikasi raysdompet, ketuk menu ⋮, pilih "Izinkan setelan terbatas", lalu ulangi langkah 1.
- **ColorOS, MIUI, dan ROM sejenis** sering mematikan layanan latar. Izinkan Autostart dan matikan penghemat baterai untuk raysdompet agar pembaca notifikasi tetap hidup.
- Nama aplikasi bisa tampil sebagai nama paket di Android 11 ke atas. Itu tidak mengganggu.

Kode native ini belum pernah dikompilasi oleh pembuatnya. Jika Android Studio menampilkan error, salin pesan lengkapnya untuk diperbaiki.

## Izin yang dipakai
`INTERNET`, `CAMERA` (foto struk dan bukti), `RECORD_AUDIO` (suara), `ACCESS_COARSE_LOCATION` dan `ACCESS_FINE_LOCATION` (Mode Harian menurut lokasi). Akses notifikasi diberikan sendiri oleh Anda di pengaturan sistem.

## Dua cara memuat aplikasi
1. **Dibundel (bawaan, `webDir: www`)**: jalan offline, tapi memperbarui aplikasi berarti membuat APK baru. Aplikasi menampilkan "Buka web" saat ada versi baru.
2. **Memuat situs langsung**: tambahkan `"url": "https://raysdompet.vercel.app"` di bagian `server` pada `capacitor.config.json`. Selalu versi terbaru, tapi butuh internet.

## Keterbatasan WebView
- **Notifikasi browser** (Web Notification) tidak tersedia di WebView. Pengingat tetap tampil di aplikasi dan lewat Telegram. Untuk notifikasi sistem, tambahkan `@capacitor/local-notifications`.
- **Lokasi** butuh izin saat dijalankan. Jika prompt tidak muncul, tambahkan `@capacitor/geolocation`.
- **Suara**: tanpa plugin speech-recognition, pakai ikon mikrofon di keyboard HP pada kolom teks.

# Membuat APK dengan Capacitor

APK ini membungkus aplikasi web di WebView Android. Penyimpanannya **terpisah** dari browser, jadi data web dan APK tidak otomatis sama.
Pakai fitur **Pengaturan > Sinkron Perangkat** untuk menyambungkannya (butuh Worker versi 1.6.8 atau lebih baru).

## Persiapan
- Node.js LTS, Android Studio (dengan Android SDK), dan JDK yang dibawa Android Studio.

## Langkah
```bash
cd capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npm run sync        # menyalin berkas web ke www lalu cap sync
npm run open        # membuka Android Studio
```
Di Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Untuk dibagikan, buat APK bertanda tangan
(**Build > Generate Signed Bundle / APK**) dan simpan berkas keystore baik-baik.

## Izin (android/app/src/main/AndroidManifest.xml)
Tambahkan di dalam `<manifest>`:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

## Dua cara memuat aplikasi
1. **Dibundel (bawaan, `webDir: www`)**: jalan offline, tapi memperbarui aplikasi berarti membuat APK baru. Aplikasi akan menampilkan "Buka web" saat ada versi baru.
2. **Memuat situs langsung**: tambahkan `"url": "https://raysdompet.vercel.app"` di bagian `server` pada `capacitor.config.json`. Selalu versi terbaru, tapi butuh internet.

## Keterbatasan WebView
- **Notifikasi browser** (Web Notification) tidak tersedia di WebView Android. Pengingat tetap tampil di dalam aplikasi dan lewat Telegram. Untuk notifikasi sistem, tambahkan plugin `@capacitor/local-notifications`.
- **Lokasi** (Mode Harian menurut lokasi) butuh izin lokasi saat dijalankan. Jika prompt tidak muncul, tambahkan plugin `@capacitor/geolocation`.
- **Kamera/galeri** untuk scan struk dan bukti memakai pemilih berkas bawaan dan butuh izin kamera di atas.
- Pilih tombol kembali Android: aplikasi menutup lembar dan dialog seperti di browser.

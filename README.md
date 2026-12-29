<div align="center">

# 🧮 LatihHitung — Belajar Perkalian & Berhitung Cepat

**Aplikasi latihan berhitung interaktif yang ramah untuk semua umur dan super ringan (APK ~50 KB!) — dilengkapi tabel perkalian 1–20, pencarian tabel angka bebas hingga `999.999`, kuis kecepatan, dan grafik evaluasi.**

[![Android APK](https://img.shields.io/badge/Android-APK%20v1.0.0%20(~50KB)-2E9E5B?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Mannnn2121/latih-hitung-android/releases/latest)
[![HTML5](https://img.shields.io/badge/HTML5-CSS3-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/)
[![Offline](https://img.shields.io/badge/100%25-Offline-1D7A85?style=for-the-badge)](#-fitur-utama)

[📥 **Download APK Terbaru**](https://github.com/Mannnn2121/latih-hitung-android/releases/latest) · [🎮 Fitur](#-fitur-utama) · [⚙️ Pengaturan Permainan](#️-pengaturan-permainan) · [🛠️ Build APK](#️-cara-build-apk)

</div>

---

## ✨ Fitur Utama

- **Super Ringan & 100% Offline**: Dibungkus sebagai Android WebView *native* Java tanpa dependensi berat (ukuran APK hanya **~50 KB**!).
- **Kumpulan Data Perkalian**:
  - Grid interaktif tabel perkalian **1 sampai 20**.
  - **Pencarian angka bebas** hingga `999.999` dalam jendela pop-up perkalian 1–10.
  - Tombol contoh cepat: `25`, `50`, `100`, `125`.
- **Mode Tes Kecepatan (5 Jenis Permainan)**:
  - **Perkalian (`×`)**
  - **Penjumlahan (`+`)**
  - **Pengurangan (`−`)**
  - **Pembagian (`÷`)**
  - **Campuran** (kombinasi keempat operasi)
- **Grafik & Evaluasi Hasil (`chart.js`)**: Visualisasi status jawaban (benar/salah/lewat waktu) serta grafik kecepatan menjawab per soal lengkap dengan filter riwayat.
- **Keypad Angka Mobile Bawaan**: Otomatis aktif di layar sentuh dan APK Android sehingga input angka cepat tanpa tertutup keyboard sistem.

---

## ⚙️ Pengaturan Permainan

Dapat dikonfigurasi sebelum memulai tes di halaman **Atur Permainan (`view-setup`)** serta kontrol global di header:

| Pengaturan | Default | Penjelasan |
| --- | --- | --- |
| **Jenis Game / Operasi** | `Perkalian (×)` | Pilih **Perkalian**, **Penjumlahan**, **Pengurangan**, **Pembagian**, atau **Campuran**. |
| **Pilihan Angka Soal** | Rentang `1–20` | Centang angka tertentu saja, tambahkan **angka kustom**, atau atur **rentang maksimal** (`maxRange`). |
| **Batas Waktu per Soal** | `10 detik` | Atur durasi hitung mundur per pertanyaan untuk melatih refleks berhitung. |
| **Jumlah Soal** | `10 soal` | Sesuaikan panjang sesi latihan sesuai kebutuhan. |
| **Efek Suara** | `Suara ON` | Tombol toggle **Suara / Mati** di header kanan atas (`SoundFX` di `js/sound.js`). |
| **Mode Keypad Mobile** | Otomatis | Mendeteksi `LatihHitungAndroid` / layar sentuh (`max-width: 780px` atau `pointer: coarse`) untuk mengaktifkan keypad bawaan. |

---

## 📂 Struktur Proyek

```text
latih-hitung-android/
├── android/
│   ├── res/               # Ikon launcher adaptif & berbagai kepadatan layar
│   ├── src/id/latihhitung/app/
│   │   └── MainActivity.java  # WebView Android offline native
│   └── AndroidManifest.xml
├── js/
│   ├── app.js             # Logika utama, navigasi view, state & keypad mobile
│   ├── chart.js           # Grafik evaluasi status & waktu menjawab
│   ├── questions.js       # Generator soal perkalian/penjumlahan/pengurangan/pembagian
│   └── sound.js           # Efek suara interaktif (toggle mute)
├── index.html             # Antarmuka utama (Beranda, Kumpulan Data, Setup, Play, Hasil)
├── styles.css             # Desain ramah segala umur & responsif
└── build-apk.ps1          # Script build APK otomatis (aapt2 + javac + d8 + zipalign + apksigner)
```

---

## 🛠️ Cara Build APK

Proyek ini menggunakan script build Android ringan tanpa memerlukan Gradle berat:

```powershell
# Jalankan langsung dari PowerShell (membutuhkan Android SDK Platform 35 & JDK 21)
.\build-apk.ps1
```

Script `build-apk.ps1` akan otomatis membersihkan tautan font eksternal agar 100% offline, menghasilkan ikon PNG multi-densitas, mengompilasi Java/DEX, melakukan `zipalign`, dan menandatangani APK.

*(File `latih-hitung.keystore` sengaja dikecualikan dari repository demi keamanan.)*

---

## 📥 Download APK

Unduh APK Android siap pasang (**`LatihHitung-v1.0.0.apk`**) di halaman [**GitHub Releases**](https://github.com/Mannnn2121/latih-hitung-android/releases/latest).

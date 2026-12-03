# TemanUMKM

Simulator keuangan dan penentu HPP untuk UMKM (SDG 8). Backend Java (Spring Boot), frontend Next.js.

## Menjalankan secara lokal
Butuh: JDK 17+, Maven, Node.js 18+, dan npm. Aplikasi berjalan di komputer ini; tidak perlu mengunggah frontend atau backend ke hosting.

Buka dua terminal dari folder proyek ini:

```powershell
# Terminal 1 - backend
Set-Location backend
mvn spring-boot:run
```

```powershell
# Terminal 2 - frontend (npm install cukup sekali)
Set-Location frontend
npm install
npm run dev
```

Buka http://localhost:3000 di browser komputer. Frontend meneruskan panggilan API ke backend lokal di port 8080 melalui `next.config.mjs`. Backend dan frontend hanya menerima koneksi lokal. Catatan usaha disimpan di browser (localStorage).

## Android tanpa backend komputer
APK menjalankan perhitungan HPP, simulasi, kas, gaji, dan ekspor Excel langsung di perangkat melalui plugin Android native. APK tidak memerlukan backend Spring Boot, koneksi internet, atau komputer saat digunakan. Data tersimpan di penyimpanan aplikasi pada HP.

APK dapat dibuat tanpa URL backend dengan workflow **Build APK** di GitHub Actions. Untuk build manual, siapkan Android Studio/SDK, lalu dari folder `frontend` jalankan:

```powershell
npm install
npx cap add android
npm run apk:sync
```

Buka `frontend/android` di Android Studio dan build APK. Jika folder `android` sudah pernah dibuat, lewati perintah `npx cap add android`. Perintah `apk:sync` juga memasang logo launcher Android. Java backend tetap tersedia untuk mode web lokal di komputer.

## Peta konsep OOP
| Konsep | Lokasi |
|---|---|
| Abstraction | `model/BiayaItem` (abstract class, method abstract `hitungBiaya`) |
| Inheritance | `BahanBaku`, `TenagaKerja`, `Overhead` extends `BiayaItem` |
| Polymorphism | `Produk.totalBiaya()` memanggil `hitungBiaya()` tanpa tahu jenisnya |
| Encapsulation | field private final + validasi di constructor |
| Interface | `strategi/StrategiHarga` diimplementasi `MarginPersen` dan `MarkupRupiah` |
| Composition | `Produk` punya `List<BiayaItem>` |

## Fitur tambahan
- **Simpanan:** produk dan riwayat perhitungan disimpan di perangkat (localStorage), bukan di server, supaya data tiap pengguna tidak tercampur. Konsekuensinya data tidak berpindah antar perangkat.
- **Pegawai:** hierarki `Pegawai` (abstract) > `PegawaiTetap`, `PegawaiHarian`, `PegawaiParuhWaktu`, dihitung polymorphic oleh `PegawaiService`. Total gaji bisa dimasukkan ke simulasi bulanan.
- **Ekspor Excel:** mode web menggunakan `Eksportir` (interface) > `XlsxEksportir` (Apache POI); mode Android membuat berkas `.xlsx` secara lokal dan membukanya lewat menu Bagikan.
- **Buku kas:** `Transaksi` (abstract) > `Pemasukan`, `Pengeluaran` (`nilaiBersih()` positif/negatif), disusun dalam `BukuKas`; `KasService` membuat rekap bulanan (`POST /api/kas/rekap`). Ikut diekspor sebagai lembar "Kas".

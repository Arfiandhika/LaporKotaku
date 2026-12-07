# LaporKotaku: visual & audio demo (Bagian 5)

Demo web untuk brief Phase 2 poin 4: UI yang memakai teknik visual dan audio lewat API standar,
untuk organisasi lokal **Majlis Bandaraya Petaling Jaya (MBPJ)**. Tampilan, alur dan istilahnya
mengikuti report final (FR1–FR23, storyboard 1–4, Nielsen 3.3) dan prototype hi-fi di Figma.
Semua laporan di demo ini **data dummy**.

## Cara menjalankan

Butuh Node.js 20.19 ke atas (atau 22).

```bash
npm install
npm run dev
```

Buka alamat yang muncul (biasanya http://localhost:5173) di **Chrome atau Edge**.
Voice note hanya jalan di dua browser itu, dan peta dasar butuh internet.
Kalau internet mati, peta tetap muncul sebagai latar polos dan pin laporan tetap tampil.

## Alur demo untuk presentasi (sekitar 3 menit)

Pilih **Side by side**: kiri app warga (HP), kanan dashboard MBPJ.

1. **Peta (visual, FR6).** Di Home, tunjukkan tab *Issues near you / Top posts / Top Hoax*,
   filter kategori dan status, dan pin bernomor yang sama dengan nomor kartu di bawahnya.
   Warna pin = status, ukuran pin = jumlah Me too, titik biru = posisi GPS warga.
2. **Lapor dengan suara (audio input, FR23).** Tap tombol kamera → *Continue to details* →
   tahan **Hold to speak**, ucapkan deskripsi, lepas, lalu teks muncul di Description.
   Pilih tingkat keparahan, lihat cek duplikat (*Same issue*), lalu *Review report* → *Submit*.
3. **Bunyi notifikasi (audio output, FR11 + FR23).** Di dashboard pilih *Three streetlights out*
   (laporan milik warga demo) → *Update status* → *Resolved* → *Save & notify residents*.
   HP warga menampilkan notifikasi dan berbunyi.
   - Status biasa: dua bip pendek
   - **Resolved**: tiga nada naik
   - **Rejected**: dua nada turun; alasan wajib dipilih (FR18)
   - Bunyi bisa dimatikan di Profile → Settings
4. **Fitur dashboard lain.** *Top Hoax*, *Forward* ke instansi lain (FR16), *Merge* duplikat
   (FR19), ubah tingkat keparahan (FR21), dan statistik di header (FR20).

Notifikasi hanya dikirim untuk laporan yang diikuti warga: laporannya sendiri
(*Three streetlights out* dan laporan baru) serta laporan yang dia beri Me too
(*Faded zebra crossing*, atau yang di-Me too saat demo).

## API yang dipakai

| Fitur | API / teknologi | Peran |
| --- | --- | --- |
| Peta laporan (FR6) | **MapLibre GL JS**, render lewat **WebGL** | Menggambar peta vektor, pin dan nomor di GPU |
| Data peta | **OpenStreetMap vector tiles** dari OpenFreeMap | Peta dasar gratis tanpa API key |
| Voice note (FR23) | **Web Speech API** (`SpeechRecognition`), Inggris dan Melayu | Ucapan diubah jadi teks |
| Bunyi notifikasi (FR23) | **Web Audio API** (`AudioContext`, `OscillatorNode`) | Nada dibuat langsung di browser |
| Tombol emergency (FR22) | Link `tel:999` | Membuka dialer HP setelah konfirmasi |

Beda dengan desain produksi di Bab 1.1.2 (sengaja disederhanakan untuk demo):
- **Speech-to-text:** demo pakai Web Speech API di browser. Desain produksi mengirim audio
  ke server lalu ke Google Cloud Speech-to-Text, supaya API key tetap di server.
- **App warga:** demo berupa web seukuran HP. Desain produksi pakai React Native dengan
  MapLibre Native, yang render lewat OpenGL ES (Android) dan Metal (iOS).
- **Bunyi:** demo membuat nada dengan Web Audio API. Desain produksi memutar file suara kecil
  yang dibundel di app saat push notification datang.
- **Backend dan AI:** belum ada. Saran kategori AI dan lokasi GPS disimulasikan, dan data
  hilang kalau halaman di-refresh.

## Struktur kode

```
src/
  theme.ts                 Warna (hijau, merah untuk Hoax/Reject/emergency), status, Low/Moderate/High
  data/reports.ts          7 kategori FR5, 13 laporan dummy di wilayah MBPJ, hitung jarak
  audio/alertSound.ts      Bunyi notifikasi (Web Audio API)
  components/
    ReportMap.tsx          Peta MapLibre GL JS (app warga dan dashboard)
    VoiceNote.tsx          Tombol mic (Web Speech API)
    ResidentApp.tsx        Home, Post detail, Profile, Help, Emergency
    ReportFlow.tsx         Alur lapor 4 langkah (storyboard 2)
    Dashboard.tsx          Dashboard MBPJ (storyboard 4)
  App.tsx                  Menghubungkan keduanya, notifikasi + bunyi
```

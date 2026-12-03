# No Sisa: catatan desain

Satu sumber keputusan desain untuk situs publik (`/`, `/paket`, `/masuk`, `/daftar`) dan aplikasi (`/app/...`).

## Brief

- Subjek: No Sisa, platform operasional dapur untuk restoran, katering, kafe, dan cloud kitchen:
  kasir, stok, prediksi kebutuhan, menu dari bahan berisiko, analisis kerugian, dan penyaluran sisa organik.
- Pembaca: pemilik dan kepala dapur (pembeli), kasir (pengguna harian), juri kompetisi bisnis, mitra pengolah.
- Tugas situs: dalam 3 detik menjelaskan apa yang dijual dan untuk siapa, lalu membawa ke pendaftaran atau
  pengajuan pilot. Tugas aplikasi: dipakai setiap hari tanpa pelatihan.
- Stack: Vite + React (proyek yang ada). Three.js untuk satu adegan 3D prosedural, GSAP + Lenis di situs publik saja.
  Alasan: aplikasi sudah React + Vite, dan Three dibutuhkan karena konsepnya objek 3D sungguhan (logo sebagai cincin).

## Concept card

```
Idea:        Logo No Sisa adalah lingkaran yang belum tertutup. Produk ini yang menutupnya.
Metaphor:    Cincin dapur: setiap kilo bahan berputar dari beli > masak > jual > salurkan > kembali ke tanah.
Signature:   Logo dibangun ulang sebagai objek 3D: cincin hijau dengan celah dan panah, mangkuk di tengah,
             bahan (wortel, brokoli, jagung) mengorbit. Saat menggulir bagian "Lingkaran", cincin berputar
             melewati lima stasiun dan celahnya menutup di stasiun terakhir.
Emotion:     Segar, rapi, bisa dipercaya. Seperti dapur yang bersih menjelang buka.
Motion verb: "berputar lalu mengunci": gerak melingkar, melambat, lalu berhenti pas di tempatnya (expo-out, tanpa pantulan).
Screenshot:  Hero hijau hutan, judul besar krem-daun di kiri, cincin 3D dengan mangkuk dan bahan di kanan.
```

Anchor (tidak bisa dipindah ke merek lain): bentuk cincin terbuka + panah + daun + mangkuk diambil langsung dari logo,
dan lima stasiunnya adalah lima modul produk yang benar-benar ada di aplikasi.

## Sistem

- Palet (dari brand sheet, tidak diubah):
  - forest `#1E5E3A` (field hero, sidebar, tombol utama), forest-950 `#0F3320` (ink)
  - leaf `#4CAF50` (grafik, status baik), leaf-100 `#EBF5E9` (permukaan), leaf-50 `#F5FAF4` (ground aplikasi)
  - amber `#FF8A00` (satu fakta penting, peringatan), gold `#FFD166` (sorotan di atas forest)
  - muted `#4C5C53` (AA di ground dan leaf-50), line `rgba(15,51,32,.12)`
- Tipe: Bricolage Grotesque (display, opsz variabel), Instrument Sans (teks dan UI), JetBrains Mono (angka kg, Rp, nomor nota).
  Semua di-self-host lewat Fontsource. Display tracking -0.035em, leading 0.95. Body 16 sampai 17px / 1.55.
- Grid: 12 kolom, max 1280px, gutter 24px. Aplikasi: sidebar 264px + konten fluid max 1440px.
- Radius: 14px untuk kartu dan panel, 999px untuk tombol (bulat seperti cincin), 10px untuk input.
- Motion: satu kurva `--ease: cubic-bezier(0.16, 1, 0.3, 1)` (expo-out). Hover tombol: isi membanjir dari kiri + panah berputar 90°.
  Aplikasi: transisi 160 sampai 240ms, tidak ada animasi per section.
- Idle: cincin 3D berputar pelan (0.04 rad/s) saat diam, berhenti saat di luar layar, mati di reduced motion.

## Komposisi situs publik

```
[Header]   logo .................. Produk  Lingkaran  Paket  FAQ   Masuk  (Coba gratis)
[Hero]     field forest: h1 besar 7 kolom | kanvas 3D cincin 5 kolom; 2 tombol; baris fakta TPA Suwung
[Masalah]  data: 4 angka besar mono + sumber (white)
[Lingkaran] pinned 3D: cincin besar di tengah, 5 stasiun berganti di kiri, progres melingkar (forest-950)
[Produk]   index list modul dengan cuplikan layar aplikasi asli (screenshot nyata, bukan div palsu)
[Kasir AI] split asimetris: screenshot kasir besar | 3 hal yang membedakan
[Untuk siapa] 3 foto dapur (restoran, katering, kafe) berbeda ukuran
[Paket]    tabel 3 paket (nama + untuk siapa + isi), tanpa harga
[FAQ]      details/summary
[CTA]      field gold: ajakan pilot
[Footer]   nama besar "No Sisa" + tautan nyata
```

## Genericness test

- Hero bukan blob gradien; objeknya logo sendiri dalam 3D.
- Paket berupa tabel, bukan tiga kartu kembar.
- Tidak ada eyebrow di atas setiap judul.
- Tidak memakai Inter, tidak memakai foto stok sebagai hero.

## Aplikasi

- Sidebar forest dengan grup: Operasional (Ringkasan, Kasir, Stok, Menu & resep), Analisis (Prediksi, Kerugian, Laporan),
  Lingkaran (Circular Recovery), Akun (Paket, Pengaturan).
- Topbar: pencarian perintah (Ctrl K), notifikasi turunan data nyata, menu akun.
- Onboarding 5 langkah dengan mangkuk 3D yang terisi tiap langkah selesai, lalu tur singkat berpanduan.
